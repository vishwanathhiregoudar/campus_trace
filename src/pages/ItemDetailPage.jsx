import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Flag,
  Image as ImageIcon,
  ImagePlus,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  CLAIM_STATUSES,
  CLAIM_STATUS_LABELS,
  FLAG_REASONS,
  FLAG_REASON_LABELS,
  FLAG_STATUSES,
  FLAG_STATUS_LABELS,
  ITEM_STATUSES,
  ITEM_TYPES,
  STATUS_LABELS,
  TYPE_LABELS,
} from '../data/constants';
import { formatDate, formatDateTime } from '../utils/formatters';
import { findPossibleMatches } from '../utils/matchItems';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { FormField, INPUT_CLASSES } from '../components/common/FormField';
import { Modal } from '../components/common/Modal';

export function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isSuspended } = useAuth();
  const {
    items,
    claims,
    flags,
    dataLoading,
    submitClaim,
    updateItem,
    deleteItem,
    updateClaimStatus,
    withdrawClaim,
    submitFlag,
  } = useData();

  const item = items.find((entry) => entry.id === id);

  const [proofDescription, setProofDescription] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [proofPhotoFile, setProofPhotoFile] = useState(null);
  const [proofPhotoPreview, setProofPhotoPreview] = useState('');
  const [proofPhotoError, setProofPhotoError] = useState('');
  const [claimError, setClaimError] = useState('');
  const [claimSuccess, setClaimSuccess] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  useEffect(() => {
    return () => {
      if (proofPhotoPreview) {
        URL.revokeObjectURL(proofPhotoPreview);
      }
    };
  }, [proofPhotoPreview]);

  const possibleMatches = useMemo(
    () => findPossibleMatches(item, items, { limit: 4, minScore: 30 }),
    [item, items]
  );

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState(false);

  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [flagReason, setFlagReason] = useState(FLAG_REASONS.INAPPROPRIATE);
  const [flagDetails, setFlagDetails] = useState('');
  const [flagError, setFlagError] = useState('');
  const [flagSuccess, setFlagSuccess] = useState('');
  const [submittingFlag, setSubmittingFlag] = useState(false);

  if (dataLoading && !item) {
    return (
      <Card className="py-10 text-center text-sm text-slate-500">
        Loading item details...
      </Card>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={ImageIcon}
          title="Item report not found"
          description="This lost or found report may have been removed or the link is invalid."
          action={
            <Link to="/browse">
              <Button>Return to Browse Items</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = user?.id === item.reportedById;
  const canManageItem = isOwner || isAdmin;
  const itemClaims = claims.filter((c) => c.itemId === item.id);
  const myClaims = itemClaims.filter((c) => c.claimantId === user?.id);
  const myPendingClaim = myClaims.find(
    (c) => c.status === CLAIM_STATUSES.PENDING
  );

  const myFlagsForItem = flags.filter(
    (f) => f.itemId === item.id && f.reporterId === user?.id
  );
  const hasActiveFlag = myFlagsForItem.some(
    (f) => f.status === FLAG_STATUSES.OPEN || f.status === FLAG_STATUSES.REVIEWING
  );

  const isLost = item.type === ITEM_TYPES.LOST;
  const canSubmitClaim =
    !isOwner &&
    !isSuspended &&
    item.status === ITEM_STATUSES.OPEN &&
    !myPendingClaim;

  const handleProofPhotoSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setProofPhotoError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProofPhotoError('Only JPG, PNG, and WEBP photographs are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProofPhotoError('Proof photograph must be 5 MB or smaller.');
      return;
    }

    if (proofPhotoPreview) {
      URL.revokeObjectURL(proofPhotoPreview);
    }
    setProofPhotoFile(file);
    setProofPhotoPreview(URL.createObjectURL(file));
  };

  const clearProofPhoto = () => {
    if (proofPhotoPreview) {
      URL.revokeObjectURL(proofPhotoPreview);
    }
    setProofPhotoFile(null);
    setProofPhotoPreview('');
    setProofPhotoError('');
  };

  const handleClaimSubmit = async (event) => {
    event.preventDefault();
    setClaimError('');
    setClaimSuccess('');

    if (proofDescription.trim().length < 15) {
      setClaimError(
        'Please provide at least 15 characters of verifying details or ownership proof.'
      );
      return;
    }

    setSubmittingClaim(true);
    try {
      await submitClaim({
        itemId: item.id,
        proofDescription,
        contactPhone,
        proofPhotoFile,
      });
      setProofDescription('');
      clearProofPhoto();
      setClaimSuccess(
        'Your claim has been submitted and is pending review by Campus Security.'
      );
    } catch (err) {
      setClaimError(err.message || 'Unable to submit claim.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    try {
      await updateItem(item.id, { status: nextStatus });
    } catch (err) {
      setClaimError(err.message || 'Unable to update status.');
    }
  };

  const handleConfirmDelete = async () => {
    setDeletingItem(true);
    try {
      await deleteItem(item.id, item.photoPath);
      navigate('/browse', { replace: true });
    } catch (err) {
      setClaimError(err.message || 'Unable to delete report.');
      setDeleteModalOpen(false);
    } finally {
      setDeletingItem(false);
    }
  };

  const handleFlagSubmit = async (event) => {
    event.preventDefault();
    setFlagError('');
    setSubmittingFlag(true);
    try {
      await submitFlag({
        itemId: item.id,
        reason: flagReason,
        details: flagDetails,
      });
      setFlagModalOpen(false);
      setFlagDetails('');
      setFlagSuccess('Report flagged for Campus Security review.');
    } catch (err) {
      setFlagError(err.message || 'Unable to submit flag.');
    } finally {
      setSubmittingFlag(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-800 hover:text-navy-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!isOwner && !isSuspended && !hasActiveFlag && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setFlagModalOpen(true)}
            >
              <Flag className="h-3.5 w-3.5 text-amber-600" />
              Flag Report
            </Button>
          )}

          {canManageItem && (
            <>
              <select
                value={item.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={isSuspended && !isAdmin}
                aria-label="Update item status"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-navy-700 focus:outline-none disabled:opacity-50"
              >
                {Object.values(ITEM_STATUSES).map((status) => (
                  <option key={status} value={status}>
                    Status: {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteModalOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Report
              </Button>
            </>
          )}
        </div>
      </div>

      {flagSuccess && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          {flagSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card padding="p-0" className="overflow-hidden">
            <div className="aspect-[16/9] w-full bg-slate-100">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-navy-50 text-navy-700">
                  <ImageIcon className="h-12 w-12 opacity-60" />
                  <span className="mt-2 text-sm font-medium">
                    No Photograph Uploaded
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-5 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={item.type}>
                  {TYPE_LABELS[item.type] || item.type} Item
                </Badge>
                <Badge variant={item.status}>
                  {STATUS_LABELS[item.status] || item.status}
                </Badge>
                {item.verifiedByAdmin && (
                  <Badge variant="navySoft">
                    <ShieldCheck className="h-3 w-3" />
                    Verified Listing
                  </Badge>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {item.title}
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Report ID: {item.id} • Posted {formatDateTime(item.createdAt)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Item Description
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                  {item.description}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Tag className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                  <div>
                    <p className="text-xs font-medium text-slate-500">Category</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {isLost ? 'Date Lost' : 'Date Found'}
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatDate(item.dateOccurred)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Campus Location
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.location}
                    </p>
                    {item.specificSpot && (
                      <p className="text-xs text-slate-600">
                        {item.specificSpot}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Reported By
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.reportedByName}
                    </p>
                    <p className="text-xs text-slate-600">
                      {item.contactPreference || 'CampusTrace Claim Portal'}
                    </p>
                  </div>
                </div>

                {item.custodyInfo && (
                  <div className="flex items-start gap-3 sm:col-span-2">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Custody / Current Status Note
                      </p>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.custodyInfo}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-navy-800" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Possible Campus Matches ({possibleMatches.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Comparing opposite{' '}
                    {isLost ? 'Found' : 'Lost'} reports by category, keywords,
                    location, and date
                  </p>
                </div>
              </div>
            </div>

            {possibleMatches.length === 0 ? (
              <p className="pt-4 text-sm text-slate-500">
                No strong opposite-type matches found yet. Check back as new
                reports are submitted.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {possibleMatches.map((match) => (
                  <Link
                    key={match.item.id}
                    to={`/items/${match.item.id}`}
                    className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-colors hover:border-navy-400 hover:bg-navy-50/40"
                  >
                    {match.item.imageUrl ? (
                      <img
                        src={match.item.imageUrl}
                        alt={match.item.title}
                        className="h-16 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg bg-navy-100 text-navy-700">
                        <ImageIcon className="h-5 w-5 opacity-60" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="navySoft">{match.score}% Match</Badge>
                        <span className="text-[11px] text-slate-500">
                          {formatDate(match.item.dateOccurred)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                        {match.item.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {match.item.location}
                      </p>
                      <p className="mt-1 truncate text-[11px] font-medium text-navy-700">
                        {match.reasons.join(' • ')}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {isAdmin && (
            <Card>
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-bold text-slate-900">
                  Admin Claim Review ({itemClaims.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Only administrators can view claimant private details and
                  approve or reject ownership claims.
                </p>
              </div>

              {itemClaims.length === 0 ? (
                <p className="pt-4 text-sm text-slate-500">
                  No claims have been submitted for this report yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {itemClaims.map((claim) => (
                    <div
                      key={claim.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {claim.claimantName}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({claim.claimantStudentId})
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {claim.claimantEmail}
                            {claim.contactPhone ? ` • ${claim.contactPhone}` : ''}
                          </p>
                        </div>
                        <Badge variant={claim.status}>
                          {CLAIM_STATUS_LABELS[claim.status]}
                        </Badge>
                      </div>

                      <p className="mt-3 text-sm text-slate-700">
                        {claim.proofDescription}
                      </p>

                      {claim.proofImageUrl && (
                        <a
                          href={claim.proofImageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block"
                        >
                          <img
                            src={claim.proofImageUrl}
                            alt="Claimant ownership proof"
                            className="h-24 w-36 rounded-lg border border-slate-200 object-cover"
                          />
                        </a>
                      )}

                      {claim.adminNote && (
                        <p className="mt-2 text-xs font-medium text-navy-800">
                          Admin Note: {claim.adminNote}
                        </p>
                      )}

                      {claim.status === CLAIM_STATUSES.PENDING && (
                        <div className="mt-3 flex gap-2">
                          <Button
                            size="sm"
                            onClick={() =>
                              updateClaimStatus(
                                claim.id,
                                CLAIM_STATUSES.APPROVED,
                                'Ownership verified by Campus Security.'
                              ).catch((err) =>
                                setClaimError(
                                  err.message || 'Unable to approve claim.'
                                )
                              )
                            }
                          >
                            Approve Claim
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              updateClaimStatus(
                                claim.id,
                                CLAIM_STATUSES.REJECTED,
                                'Insufficient identifying proof provided.'
                              ).catch((err) =>
                                setClaimError(
                                  err.message || 'Unable to reject claim.'
                                )
                              )
                            }
                          >
                            Reject Claim
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <ClipboardCheck className="h-5 w-5 text-navy-800" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {isLost ? 'Found This Item?' : 'Claim This Item'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isLost
                    ? 'Submit recovery details for Campus Security review'
                    : 'Verify ownership to arrange pickup'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {claimSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  {claimSuccess}
                </div>
              )}

              {claimError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {claimError}
                </div>
              )}

              {myClaims.length > 0 && (
                <div className="space-y-2.5">
                  {myClaims.map((claim) => (
                    <div
                      key={claim.id}
                      className="rounded-lg border border-navy-200 bg-navy-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-navy-900">
                          Your Claim Status
                        </span>
                        <Badge variant={claim.status}>
                          {CLAIM_STATUS_LABELS[claim.status]}
                        </Badge>
                      </div>
                      <p className="mt-2 text-xs text-slate-700">
                        {claim.proofDescription}
                      </p>
                      {claim.proofImageUrl && (
                        <a
                          href={claim.proofImageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block"
                        >
                          <img
                            src={claim.proofImageUrl}
                            alt="Submitted proof"
                            className="h-20 w-28 rounded-lg border border-slate-200 object-cover"
                          />
                        </a>
                      )}
                      {claim.adminNote && (
                        <p className="mt-2 text-xs font-medium text-navy-800">
                          Reviewer Note: {claim.adminNote}
                        </p>
                      )}
                      {claim.status === CLAIM_STATUSES.PENDING && (
                        <button
                          type="button"
                          onClick={() =>
                            withdrawClaim(claim.id, claim.proofPhotoPath).catch(
                              (err) =>
                                setClaimError(
                                  err.message || 'Unable to withdraw claim.'
                                )
                            )
                          }
                          className="mt-2.5 text-xs font-semibold text-rose-700 hover:underline"
                        >
                          Withdraw Pending Claim
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {myFlagsForItem.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-900">
                      Your Flag Report
                    </span>
                    <Badge variant={myFlagsForItem[0].status}>
                      {FLAG_STATUS_LABELS[myFlagsForItem[0].status]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-amber-800">
                    Reason: {FLAG_REASON_LABELS[myFlagsForItem[0].reason]}
                  </p>
                </div>
              )}

              {isOwner && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                  You created this report. Use the status dropdown above to mark
                  it as <strong>Claimed</strong> or <strong>Resolved</strong>{' '}
                  once handled.
                </div>
              )}

              {!isOwner && isSuspended && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
                  Suspended accounts cannot submit new claims or flags.
                </div>
              )}

              {!isOwner && item.status !== ITEM_STATUSES.OPEN && (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    This item is currently marked as{' '}
                    <strong>{STATUS_LABELS[item.status]}</strong> and is no
                    longer accepting new claims.
                  </span>
                </div>
              )}

              {canSubmitClaim && (
                <form onSubmit={handleClaimSubmit} className="space-y-4">
                  <FormField
                    label={
                      isLost
                        ? 'Where did you find it / contact details?'
                        : 'Proof of Ownership'
                    }
                    htmlFor="claim-proof"
                    hint={
                      isLost
                        ? 'Describe where the item is held for Campus Security verification.'
                        : 'Mention unique identifiers (serial number, lock screen, stickers, or contents).'
                    }
                    required
                  >
                    <textarea
                      id="claim-proof"
                      rows={4}
                      value={proofDescription}
                      onChange={(e) => setProofDescription(e.target.value)}
                      placeholder="Provide specific identifying details..."
                      className={INPUT_CLASSES}
                    />
                  </FormField>

                  <FormField label="Contact Phone" htmlFor="claim-phone">
                    <div className="relative">
                      <Phone className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                      <input
                        id="claim-phone"
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="(555) 123-4567"
                        className={`${INPUT_CLASSES} pl-9`}
                      />
                    </div>
                  </FormField>

                  <FormField
                    label="Optional Proof Photograph"
                    htmlFor="claim-proof-photo"
                    error={proofPhotoError}
                    hint="Receipt, serial sticker, or prior photo of your item (JPG/PNG/WEBP, max 5 MB)"
                  >
                    {proofPhotoPreview ? (
                      <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                        <img
                          src={proofPhotoPreview}
                          alt="Proof preview"
                          className="max-h-40 w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={clearProofPhoto}
                          className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-rose-700 shadow-xs hover:bg-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="claim-proof-photo"
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-semibold text-navy-800 hover:border-navy-500 hover:bg-navy-50/40"
                      >
                        <ImagePlus className="h-4 w-4" />
                        Attach Proof Photo (Optional)
                        <input
                          id="claim-proof-photo"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleProofPhotoSelect}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </FormField>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submittingClaim}
                  >
                    {submittingClaim
                      ? 'Submitting...'
                      : isLost
                      ? 'Submit Recovery Report'
                      : 'Submit Ownership Claim'}
                  </Button>
                </form>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Item Report"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently delete{' '}
          <strong className="text-slate-900">{item.title}</strong> and any
          associated claims and flags? This action cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirmDelete}
            disabled={deletingItem}
          >
            {deletingItem ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={flagModalOpen}
        onClose={() => setFlagModalOpen(false)}
        title="Flag Report for Admin Review"
      >
        <form onSubmit={handleFlagSubmit} className="space-y-4">
          {flagError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {flagError}
            </div>
          )}

          <FormField label="Reason for Flagging" htmlFor="flag-reason" required>
            <select
              id="flag-reason"
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              className={INPUT_CLASSES}
            >
              {Object.values(FLAG_REASONS).map((reasonKey) => (
                <option key={reasonKey} value={reasonKey}>
                  {FLAG_REASON_LABELS[reasonKey]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Additional Details"
            htmlFor="flag-details"
            hint="Optional context for Campus Security moderators"
          >
            <textarea
              id="flag-details"
              rows={3}
              value={flagDetails}
              onChange={(e) => setFlagDetails(e.target.value)}
              placeholder="Explain why this listing requires admin review..."
              className={INPUT_CLASSES}
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setFlagModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submittingFlag}>
              {submittingFlag ? 'Submitting...' : 'Submit Flag'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
