// Decides where clicking a notification may take the user.
// Only the user's own dashboard is allowed; anything else returns null, so the
// notification is just marked as read instead of bouncing to the Home page.
const DASHBOARD = { customer: '/customer', vendor: '/vendor', admin: '/admin' };

export function notificationTarget(link, role) {
    if (!link || !link.startsWith('/') || !DASHBOARD[role]) return null;
    const url = new URL(link, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname !== DASHBOARD[role]) return null;
    // the "Write a Review" tab now lives inside My Bookings
    if (role === 'customer' && url.searchParams.get('tab') === 'reviews') {
        url.searchParams.set('tab', 'bookings');
    }
    return url.pathname + url.search;
}
