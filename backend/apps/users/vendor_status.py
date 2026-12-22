"""Vendor availability for new customer bookings."""
FROZEN_VENDOR_STATUSES = ('suspended',)
VENDOR_FROZEN_MESSAGE = 'This vendor is currently unavailable for new bookings.'


def exclude_frozen_vendors(qs, vendor_path='vendor'):
    """Hide rows belonging to suspended vendors. Nothing is deleted or modified, so
    reinstating the vendor makes everything reappear. Vendors with no profile are kept."""
    return qs.exclude(**{f'{vendor_path}__vendor_profile__status__in': FROZEN_VENDOR_STATUSES})


def vendor_is_frozen(vendor_user_id):
    from .models import VendorProfile
    return VendorProfile.objects.filter(
        user_id=vendor_user_id, status__in=FROZEN_VENDOR_STATUSES).exists()
