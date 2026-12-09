import { fetchLandlordDashboard } from '../api/landlord.api.js';
import { renderNavbar } from '../components/navbar.js';
import { createVerificationChip } from '../components/verificationChip.js';
import { requireRole } from '../utils/guard.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';

const summaryRoot = document.getElementById('summary-root');
const propertyRoot = document.getElementById('property-root');

function createStat(label, value) {
    return el('div', { className: 'stat-card' }, [
        el('p', { className: 'stat-value', text: String(value) }),
        el('p', { className: 'stat-label', text: label })
    ]);
}

function renderSummary(summary) {
    clear(summaryRoot);

    const rating = summary.avg_rating !== null ? `★ ${summary.avg_rating}` : 'None yet';

    summaryRoot.append(el('div', { className: 'stat-grid' }, [
        createStat('Properties', summary.property_count),
        createStat('Verified', summary.verified_count),
        createStat('Listings', summary.listing_count),
        createStat('Vacant', summary.vacant_count),
        createStat('Occupied', summary.occupied_count),
        createStat('Average rating', rating)
    ]));
}

function createPropertyCard(property) {
    const rating = property.avg_rating !== null ? ` · ★ ${property.avg_rating}` : '';

    return el('div', { className: 'property-card' }, [
        el('div', { className: 'property-card-top' }, [
            el('h3', { className: 'property-name', text: property.name }),
            createVerificationChip(property)
        ]),
        el('p', { className: 'card-meta', text: property.area || 'Area not set' }),
        el('p', { className: 'card-meta', text: `${property.listing_count} listings · ${property.vacant_count} vacant${rating}` }),
        el('div', { className: 'card-actions' }, [
            el('a', { className: 'button', text: 'Manage listings', attrs: { href: `manage-property.html?id=${property.id}` } }),
            el('a', { className: 'button button-secondary', text: 'Add a listing', attrs: { href: `add-listing.html?property=${property.id}` } })
        ])
    ]);
}

function renderProperties(properties) {
    clear(propertyRoot);

    if (properties.length === 0) {
        propertyRoot.append(
            el('p', { className: 'state-message', text: 'You have no properties yet. Add your first one to start listing rooms.' }),
            el('a', { className: 'button', text: 'Add a property', attrs: { href: 'add-property.html' } })
        );
        return;
    }

    propertyRoot.append(el('div', { className: 'property-grid' }, properties.map(createPropertyCard)));
}

async function init() {
    renderNavbar();

    const user = await requireRole(['landlord', 'admin'], 'This page is for landlords and caretakers.');

    if (!user) {
        return;
    }

    showSkeleton(summaryRoot, { count: 4 });
    showSkeleton(propertyRoot, { count: 3, variant: 'property' });
    try {
        const data = await fetchLandlordDashboard();

        renderSummary(data.summary);
        renderProperties(data.properties);
    } catch (error) {
        clear(summaryRoot);
        clear(propertyRoot);
        propertyRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

init();