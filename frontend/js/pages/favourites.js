import { fetchSavedListings } from '../api/listings.api.js';
import { renderNavbar } from '../components/navbar.js';
import { createListingCard } from '../components/listingCard.js';
import { getToken } from '../utils/storage.js';
import { el, clear } from '../utils/dom.js';
import { navigateWithTransition } from '../utils/navigation.js';
import { showSkeleton } from '../utils/skeleton.js';

const root = document.getElementById('favourites-root');

async function loadFavourites() {
    showSkeleton(root, { count: 3, variant: 'listing' });

    if (!getToken()) {
        const next = `favourites.html${window.location.search}`;
        navigateWithTransition(`login.html?next=${encodeURIComponent(next)}`);
        return;
    }

    try {
        const result = await fetchSavedListings({ limit: 50 });
        if (result.data.length === 0) {
            root.append(
                el('p', { className: 'state-message', text: 'You haven’t saved any homes yet. Tap the heart on a listing to keep it here.' }),
                el('a', { className: 'button', text: 'Explore listings', attrs: { href: 'index.html' } })
            );
            return;
        }

        const grid = el('div', { className: 'listing-grid' });
        const cards = new Map();
        const render = () => {
            grid.replaceChildren(...result.data.filter((listing) => cards.has(listing.id)).map((listing) => cards.get(listing.id)));
            if (grid.childElementCount === 0) {
                clear(root);
                root.append(
                    el('p', { className: 'state-message', text: 'Your favourites list is empty. Tap the heart on a listing to save one.' }),
                    el('a', { className: 'button', text: 'Explore listings', attrs: { href: 'index.html' } })
                );
            }
        };

        for (const listing of result.data) {
            cards.set(listing.id, createListingCard(listing, {
                isSaved: true,
                onUnsave: (id) => {
                    cards.delete(id);
                    render();
                }
            }));
        }

        root.append(grid);
        render();
    } catch (error) {
        root.append(el('p', { className: 'state-message', text: error.message }));
    }
}

renderNavbar();
loadFavourites();
