import { assertSupabase } from '../lib/supabaseClient';
import { CLAIM_STATUSES, USER_ROLES } from '../data/constants';

const ITEM_PHOTOS_BUCKET = 'item-photos';
const CLAIM_PROOFS_BUCKET = 'claim-proofs';
const SIGNED_URL_EXPIRY_SECONDS = 3600;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const ITEM_SELECT_FIELDS = `
  id,
  reporter_id,
  reporter_name,
  category_id,
  type,
  title,
  description,
  location,
  specific_spot,
  date_occurred,
  custody_info,
  contact_preference,
  photo_path,
  status,
  verified_by_admin,
  created_at,
  updated_at,
  categories ( id, name, slug )
`;

function mapProfileAndRole(profile, roleRow, authUser) {
  return {
    id: profile?.id || authUser.id,
    name:
      profile?.full_name ||
      authUser.user_metadata?.full_name ||
      authUser.email?.split('@')[0] ||
      'Student',
    email: profile?.email || authUser.email || '',
    studentId:
      profile?.student_id || authUser.user_metadata?.student_id || 'N/A',
    department:
      profile?.department ||
      authUser.user_metadata?.department ||
      'General Studies',
    phone: profile?.phone || '',
    isSuspended: Boolean(profile?.is_suspended),
    suspendedReason: profile?.suspended_reason || '',
    suspendedAt: profile?.suspended_at || null,
    role: roleRow?.role || USER_ROLES.STUDENT,
    createdAt: profile?.created_at || authUser.created_at,
  };
}

export async function fetchCurrentUserRecord(authUser) {
  if (!authUser) return null;
  const supabase = assertSupabase();

  const [profileResult, roleResult] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'id, full_name, email, student_id, department, phone, is_suspended, suspended_reason, suspended_at, created_at'
      )
      .eq('id', authUser.id)
      .maybeSingle(),
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', authUser.id)
      .maybeSingle(),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (roleResult.error) throw roleResult.error;

  return mapProfileAndRole(profileResult.data, roleResult.data, authUser);
}

export async function updateOwnProfile(userId, updates) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.name.trim(),
      department: updates.department.trim() || 'General Studies',
      phone: updates.phone?.trim() || null,
    })
    .eq('id', userId)
    .select(
      'id, full_name, email, student_id, department, phone, is_suspended, suspended_reason, suspended_at, created_at'
    )
    .single();

  if (error) throw error;
  return data;
}

export async function fetchCategories() {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, sort_order, is_active')
    .order('sort_order', { ascending: true });

  if (error) throw error;
  return data || [];
}

async function attachSignedUrls(records, bucket, pathKey, urlKey) {
  const supabase = assertSupabase();
  const paths = records.map((row) => row[pathKey]).filter(Boolean);

  if (paths.length === 0) {
    return records.map((row) => ({ ...row, [urlKey]: '' }));
  }

  const { data: signedData, error } = await supabase.storage
    .from(bucket)
    .createSignedUrls(paths, SIGNED_URL_EXPIRY_SECONDS);

  if (error) {
    return records.map((row) => ({ ...row, [urlKey]: '' }));
  }

  const urlByPath = new Map();
  for (const entry of signedData || []) {
    if (entry.path && entry.signedUrl) {
      urlByPath.set(entry.path, entry.signedUrl);
    }
  }

  return records.map((row) => ({
    ...row,
    [urlKey]: row[pathKey] ? urlByPath.get(row[pathKey]) || '' : '',
  }));
}

function normalizeItemRow(row) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    categoryId: row.category_id,
    category: row.categories?.name || 'Other',
    location: row.location,
    specificSpot: row.specific_spot || '',
    dateOccurred: row.date_occurred,
    description: row.description,
    custodyInfo: row.custody_info || '',
    contactPreference: row.contact_preference || 'CampusTrace Claim Portal',
    photoPath: row.photo_path || '',
    imageUrl: row.imageUrl || '',
    status: row.status,
    verifiedByAdmin: Boolean(row.verified_by_admin),
    reportedById: row.reporter_id,
    reportedByName: row.reporter_name || 'Campus Member',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchItems() {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('items')
    .select(ITEM_SELECT_FIELDS)
    .order('created_at', { ascending: false });

  if (error) throw error;
  const withUrls = await attachSignedUrls(
    data || [],
    ITEM_PHOTOS_BUCKET,
    'photo_path',
    'imageUrl'
  );
  return withUrls.map(normalizeItemRow);
}

export async function searchItems({
  query = '',
  type = 'all',
  categoryId = 'all',
  location = 'all',
  status = 'all',
  sortBy = 'newest',
} = {}) {
  const supabase = assertSupabase();
  let dbQuery = supabase.from('items').select(ITEM_SELECT_FIELDS);

  if (type && type !== 'all') {
    dbQuery = dbQuery.eq('type', type);
  }
  if (categoryId && categoryId !== 'all') {
    dbQuery = dbQuery.eq('category_id', categoryId);
  }
  if (location && location !== 'all') {
    dbQuery = dbQuery.eq('location', location);
  }
  if (status && status !== 'all') {
    dbQuery = dbQuery.eq('status', status);
  }

  const sanitizedSearch = query
    .trim()
    .replace(/[,()%_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (sanitizedSearch) {
    dbQuery = dbQuery.or(
      `title.ilike.%${sanitizedSearch}%,description.ilike.%${sanitizedSearch}%,location.ilike.%${sanitizedSearch}%,specific_spot.ilike.%${sanitizedSearch}%`
    );
  }

  const ascending = sortBy === 'oldest';
  dbQuery = dbQuery
    .order('date_occurred', { ascending })
    .order('created_at', { ascending });

  const { data, error } = await dbQuery;
  if (error) throw error;

  const withUrls = await attachSignedUrls(
    data || [],
    ITEM_PHOTOS_BUCKET,
    'photo_path',
    'imageUrl'
  );
  return withUrls.map(normalizeItemRow);
}

function generateUniqueId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function uploadPrivatePhoto(bucket, file, userId) {
  if (!file) return '';
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, and WEBP photographs are allowed.');
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error('Photograph must be 5 MB or smaller.');
  }

  const supabase = assertSupabase();
  const ext =
    file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
      ? 'webp'
      : 'jpg';
  const filePath = `${userId}/${generateUniqueId()}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
    contentType: file.type,
    upsert: false,
  });

  if (error) throw error;
  return filePath;
}

async function deletePrivatePhoto(bucket, photoPath) {
  if (!photoPath) return;
  const supabase = assertSupabase();
  await supabase.storage.from(bucket).remove([photoPath]);
}

export async function createItemReport(itemData, userId) {
  const supabase = assertSupabase();
  let uploadedPath = '';

  if (itemData.photoFile) {
    uploadedPath = await uploadPrivatePhoto(
      ITEM_PHOTOS_BUCKET,
      itemData.photoFile,
      userId
    );
  }

  const { data, error } = await supabase
    .from('items')
    .insert({
      reporter_id: userId,
      reporter_name: itemData.reporterName || 'Campus Member',
      category_id: itemData.categoryId,
      type: itemData.type,
      title: itemData.title.trim(),
      description: itemData.description.trim(),
      location: itemData.location,
      specific_spot: itemData.specificSpot?.trim() || null,
      date_occurred: itemData.dateOccurred,
      custody_info: itemData.custodyInfo?.trim() || null,
      contact_preference:
        itemData.contactPreference?.trim() || 'CampusTrace Claim Portal',
      photo_path: uploadedPath || null,
    })
    .select(ITEM_SELECT_FIELDS)
    .single();

  if (error) {
    if (uploadedPath) {
      await deletePrivatePhoto(ITEM_PHOTOS_BUCKET, uploadedPath);
    }
    throw error;
  }

  const [withUrl] = await attachSignedUrls(
    [data],
    ITEM_PHOTOS_BUCKET,
    'photo_path',
    'imageUrl'
  );
  return normalizeItemRow(withUrl);
}

export async function updateItemReport(itemId, updates) {
  const supabase = assertSupabase();
  const payload = {};
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.verifiedByAdmin !== undefined) {
    payload.verified_by_admin = updates.verifiedByAdmin;
  }
  if (updates.custodyInfo !== undefined) {
    payload.custody_info = updates.custodyInfo;
  }

  const { error } = await supabase.from('items').update(payload).eq('id', itemId);
  if (error) throw error;
}

export async function deleteItemReport(itemId, photoPath) {
  const supabase = assertSupabase();
  const { error } = await supabase.from('items').delete().eq('id', itemId);
  if (error) throw error;
  if (photoPath) {
    await deletePrivatePhoto(ITEM_PHOTOS_BUCKET, photoPath);
  }
}

export async function fetchClaims({ isAdmin, currentUser }) {
  const supabase = assertSupabase();
  const selectFields = isAdmin
    ? `
      id,
      item_id,
      claimant_id,
      proof_description,
      proof_photo_path,
      contact_phone,
      status,
      admin_note,
      reviewed_by,
      reviewed_at,
      created_at,
      updated_at,
      items ( id, title, type, status ),
      profiles!claims_claimant_id_fkey ( id, full_name, email, student_id )
    `
    : `
      id,
      item_id,
      claimant_id,
      proof_description,
      proof_photo_path,
      contact_phone,
      status,
      admin_note,
      reviewed_by,
      reviewed_at,
      created_at,
      updated_at,
      items ( id, title, type, status )
    `;

  const { data, error } = await supabase
    .from('claims')
    .select(selectFields)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const withProofUrls = await attachSignedUrls(
    data || [],
    CLAIM_PROOFS_BUCKET,
    'proof_photo_path',
    'proofImageUrl'
  );

  return withProofUrls.map((row) => ({
    id: row.id,
    itemId: row.item_id,
    itemTitle: row.items?.title || 'Campus Item',
    itemType: row.items?.type || 'found',
    itemStatus: row.items?.status || 'open',
    claimantId: row.claimant_id,
    claimantName:
      row.profiles?.full_name ||
      (row.claimant_id === currentUser?.id ? currentUser.name : 'Student'),
    claimantEmail:
      row.profiles?.email ||
      (row.claimant_id === currentUser?.id ? currentUser.email : ''),
    claimantStudentId:
      row.profiles?.student_id ||
      (row.claimant_id === currentUser?.id ? currentUser.studentId : ''),
    contactPhone: row.contact_phone || '',
    proofDescription: row.proof_description,
    proofPhotoPath: row.proof_photo_path || '',
    proofImageUrl: row.proofImageUrl || '',
    status: row.status,
    adminNote: row.admin_note || '',
    reviewedAt: row.reviewed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function submitItemClaim({
  itemId,
  claimantId,
  proofDescription,
  contactPhone,
  proofPhotoFile,
}) {
  const supabase = assertSupabase();
  let uploadedProofPath = '';

  if (proofPhotoFile) {
    uploadedProofPath = await uploadPrivatePhoto(
      CLAIM_PROOFS_BUCKET,
      proofPhotoFile,
      claimantId
    );
  }

  const { error } = await supabase.from('claims').insert({
    item_id: itemId,
    claimant_id: claimantId,
    proof_description: proofDescription.trim(),
    proof_photo_path: uploadedProofPath || null,
    contact_phone: contactPhone?.trim() || null,
    status: CLAIM_STATUSES.PENDING,
  });

  if (error) {
    if (uploadedProofPath) {
      await deletePrivatePhoto(CLAIM_PROOFS_BUCKET, uploadedProofPath);
    }
    if (error.code === '23505') {
      throw new Error('You already have a pending claim for this item.');
    }
    throw error;
  }
}

export async function reviewClaim({ claimId, status, adminNote, reviewerId }) {
  const supabase = assertSupabase();
  const { error } = await supabase
    .from('claims')
    .update({
      status,
      admin_note: adminNote?.trim() || null,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', claimId);

  if (error) throw error;
}

export async function withdrawItemClaim(claimId, proofPhotoPath) {
  const supabase = assertSupabase();
  const { error } = await supabase.from('claims').delete().eq('id', claimId);
  if (error) throw error;
  if (proofPhotoPath) {
    await deletePrivatePhoto(CLAIM_PROOFS_BUCKET, proofPhotoPath);
  }
}

export async function fetchFlags({ isAdmin }) {
  const supabase = assertSupabase();
  const selectFields = isAdmin
    ? `
      id,
      item_id,
      reporter_id,
      reason,
      details,
      status,
      resolution_note,
      resolved_by,
      resolved_at,
      created_at,
      updated_at,
      items ( id, title, type, status, location ),
      profiles!reports_flags_reporter_id_fkey ( id, full_name, email, student_id )
    `
    : `
      id,
      item_id,
      reporter_id,
      reason,
      details,
      status,
      resolution_note,
      resolved_at,
      created_at,
      updated_at,
      items ( id, title, type, status, location )
    `;

  const { data, error } = await supabase
    .from('reports_flags')
    .select(selectFields)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((row) => ({
    id: row.id,
    itemId: row.item_id,
    itemTitle: row.items?.title || 'Removed Item',
    itemType: row.items?.type || 'found',
    itemStatus: row.items?.status || 'open',
    itemLocation: row.items?.location || '',
    reporterId: row.reporter_id,
    reporterName: row.profiles?.full_name || 'Student',
    reporterEmail: row.profiles?.email || '',
    reporterStudentId: row.profiles?.student_id || '',
    reason: row.reason,
    details: row.details || '',
    status: row.status,
    resolutionNote: row.resolution_note || '',
    resolvedAt: row.resolved_at || null,
    createdAt: row.created_at,
  }));
}

export async function submitReportFlag({ itemId, reporterId, reason, details }) {
  const supabase = assertSupabase();
  const { error } = await supabase.from('reports_flags').insert({
    item_id: itemId,
    reporter_id: reporterId,
    reason,
    details: details?.trim() || null,
    status: 'open',
  });

  if (error) {
    if (error.code === '23505') {
      throw new Error('You already have an active flag on this report.');
    }
    throw error;
  }
}

export async function reviewReportFlag({
  flagId,
  status,
  resolutionNote,
  resolvedBy,
}) {
  const supabase = assertSupabase();
  const isFinal = status === 'resolved' || status === 'dismissed';
  const { error } = await supabase
    .from('reports_flags')
    .update({
      status,
      resolution_note: resolutionNote?.trim() || null,
      resolved_by: isFinal ? resolvedBy : null,
      resolved_at: isFinal ? new Date().toISOString() : null,
    })
    .eq('id', flagId);

  if (error) throw error;
}

export async function fetchAdminUsers() {
  const supabase = assertSupabase();
  const [profilesRes, rolesRes] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'id, full_name, email, student_id, department, phone, is_suspended, suspended_reason, suspended_at, created_at'
      )
      .order('created_at', { ascending: false }),
    supabase.from('user_roles').select('user_id, role'),
  ]);

  if (profilesRes.error) throw profilesRes.error;
  if (rolesRes.error) throw rolesRes.error;

  const roleMap = new Map(
    (rolesRes.data || []).map((entry) => [entry.user_id, entry.role])
  );

  return (profilesRes.data || []).map((profile) => ({
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    studentId: profile.student_id,
    department: profile.department,
    phone: profile.phone || '',
    isSuspended: Boolean(profile.is_suspended),
    suspendedReason: profile.suspended_reason || '',
    suspendedAt: profile.suspended_at,
    role: roleMap.get(profile.id) || USER_ROLES.STUDENT,
    createdAt: profile.created_at,
  }));
}

export async function updateUserSuspension({ targetUserId, suspend, reason }) {
  const supabase = assertSupabase();
  const { error } = await supabase
    .from('profiles')
    .update({
      is_suspended: suspend,
      suspended_reason: suspend
        ? reason?.trim() || 'Suspended by Campus Admin'
        : null,
      suspended_at: suspend ? new Date().toISOString() : null,
    })
    .eq('id', targetUserId);

  if (error) throw error;
}

export async function updateUserRole({ targetUserId, role, assignedBy }) {
  const supabase = assertSupabase();
  const { error } = await supabase
    .from('user_roles')
    .update({
      role,
      assigned_by: assignedBy,
    })
    .eq('user_id', targetUserId);

  if (error) throw error;
}
