const statusKeyMap: Record<string, string> = {
  submitted: 'orders.statusSubmitted',
  review: 'orders.statusReview',
  assigned: 'orders.statusAssigned',
  in_progress: 'orders.statusInProgress',
  approval_pending: 'orders.statusApprovalPending',
  revision_requested: 'orders.statusRevisionRequested',
  delivered: 'orders.statusDelivered',
  archived: 'orders.statusArchived',
  cancelled: 'orders.statusCancelled',
};

const designTypeKeyMap: Record<string, string> = {
  logo: 'orders.typeLogo',
  branding: 'orders.typeBranding',
  packaging: 'orders.typePackaging',
  flyer: 'orders.typeFlyer',
  banner: 'orders.typeBanner',
  social_media: 'orders.typeSocialMedia',
  business_card: 'orders.typeBusinessCard',
  brochure: 'orders.typeBrochure',
  poster: 'orders.typePoster',
  other: 'orders.typeOther',
};

const priorityKeyMap: Record<string, string> = {
  low: 'orders.priorityLow',
  medium: 'orders.priorityMedium',
  high: 'orders.priorityHigh',
  urgent: 'orders.priorityUrgent',
};

const paymentStatusKeyMap: Record<string, string> = {
  unpaid: 'orders.paymentUnpaid',
  partial: 'orders.paymentPartial',
  paid: 'orders.paymentPaid',
};

const sourceKeyMap: Record<string, string> = {
  manual: 'orders.sourceManual',
  website: 'orders.sourceWebsite',
  referral: 'orders.sourceReferral',
  social_media: 'orders.sourceSocialMedia',
};

export function getStatusKey(status: string): string {
  return statusKeyMap[status] || status;
}

export function getDesignTypeKey(type: string): string {
  return designTypeKeyMap[type] || type;
}

export function getPriorityKey(priority: string): string {
  return priorityKeyMap[priority] || priority;
}

export function getPaymentStatusKey(status: string): string {
  return paymentStatusKeyMap[status] || status;
}

export function getSourceKey(source: string): string {
  return sourceKeyMap[source] || source;
}
