import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  createItemReport,
  deleteItemReport,
  fetchAdminUsers,
  fetchCategories,
  fetchClaims,
  fetchFlags,
  fetchItems,
  reviewClaim,
  reviewReportFlag,
  searchItems as supabaseSearchItems,
  submitItemClaim,
  submitReportFlag,
  updateItemReport,
  updateUserRole as supabaseUpdateUserRole,
  updateUserSuspension,
  withdrawItemClaim,
} from '../services/supabaseService';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user, isAuthenticated, isAdmin, isConfigured } = useAuth();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [flags, setFlags] = useState([]);
  const [users, setUsers] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  const refreshData = useCallback(async () => {
    if (!isConfigured || !isAuthenticated || !user) {
      setCategories([]);
      setItems([]);
      setClaims([]);
      setFlags([]);
      setUsers([]);
      return;
    }

    setDataLoading(true);
    setDataError('');
    try {
      const [categoriesData, itemsData, claimsData, flagsData, usersData] =
        await Promise.all([
          fetchCategories(),
          fetchItems(),
          fetchClaims({ isAdmin, currentUser: user }),
          fetchFlags({ isAdmin }),
          isAdmin ? fetchAdminUsers() : Promise.resolve([]),
        ]);

      setCategories(categoriesData);
      setItems(itemsData);
      setClaims(claimsData);
      setFlags(flagsData);
      setUsers(usersData);
    } catch (err) {
      setDataError(err.message || 'Failed to load CampusTrace data.');
    } finally {
      setDataLoading(false);
    }
  }, [isConfigured, isAuthenticated, isAdmin, user]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const searchItems = useCallback(
    async (filters) => {
      if (!isConfigured || !isAuthenticated) return [];
      return supabaseSearchItems(filters);
    },
    [isConfigured, isAuthenticated]
  );

  const createItem = async (itemData) => {
    if (!user) throw new Error('You must be signed in to report an item.');
    const created = await createItemReport(
      { ...itemData, reporterName: user.name },
      user.id
    );
    await refreshData();
    return created;
  };

  const updateItem = async (itemId, updates) => {
    await updateItemReport(itemId, updates);
    await refreshData();
  };

  const deleteItem = async (itemId, photoPath) => {
    await deleteItemReport(itemId, photoPath);
    await refreshData();
  };

  const submitClaim = async ({
    itemId,
    proofDescription,
    contactPhone,
    proofPhotoFile,
  }) => {
    if (!user) throw new Error('You must be signed in to submit a claim.');
    await submitItemClaim({
      itemId,
      claimantId: user.id,
      proofDescription,
      contactPhone,
      proofPhotoFile,
    });
    await refreshData();
  };

  const updateClaimStatus = async (claimId, status, adminNote) => {
    if (!user) throw new Error('Admin session required.');
    await reviewClaim({
      claimId,
      status,
      adminNote,
      reviewerId: user.id,
    });
    await refreshData();
  };

  const withdrawClaim = async (claimId, proofPhotoPath) => {
    await withdrawItemClaim(claimId, proofPhotoPath);
    await refreshData();
  };

  const submitFlag = async ({ itemId, reason, details }) => {
    if (!user) throw new Error('You must be signed in to flag a report.');
    await submitReportFlag({
      itemId,
      reporterId: user.id,
      reason,
      details,
    });
    await refreshData();
  };

  const handleReviewFlag = async ({ flagId, status, resolutionNote }) => {
    if (!user) throw new Error('Admin session required.');
    await reviewReportFlag({
      flagId,
      status,
      resolutionNote,
      resolvedBy: user.id,
    });
    await refreshData();
  };

  const setUserSuspension = async ({ targetUserId, suspend, reason }) => {
    await updateUserSuspension({ targetUserId, suspend, reason });
    await refreshData();
  };

  const setUserRole = async ({ targetUserId, role }) => {
    if (!user) throw new Error('Admin session required.');
    await supabaseUpdateUserRole({
      targetUserId,
      role,
      assignedBy: user.id,
    });
    await refreshData();
  };

  const value = {
    categories,
    items,
    claims,
    flags,
    users,
    dataLoading,
    dataError,
    refreshData,
    searchItems,
    createItem,
    updateItem,
    deleteItem,
    submitClaim,
    updateClaimStatus,
    withdrawClaim,
    submitFlag,
    reviewFlag: handleReviewFlag,
    setUserSuspension,
    setUserRole,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used inside DataProvider');
  }
  return context;
}
