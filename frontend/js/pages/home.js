import { fetchListings, fetchListingTypes } from '../api/listings.api.js';
import { renderNavbar } from '../components/navbar.js';
import { createListingCard } from '../components/listingCard.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';

const PAGE_SIZE = 12;

const filterForm = document.getElementById('filter-form');
const areaInput = document.getElementById('filter-area');
const typeSelect = document.getElementById('filter-type');
const minRentInput = document.getElementById('filter-min-rent');
const maxRentInput = document.getElementById('filter-max-rent');
const sortSelect = document.getElementById('filter-sort');
const vacantCheckbox = document.getElementById('filter-vacant');
const resetButton = document.getElementById('filter-reset');
const resultsSummary = document.getElementById('results-summary');
const listingGrid = document.getElementById('listing-grid');
const pagination = document.getElementById('pagination');

let currentPage = 1;

function readFilters() {
    return {
        area: areaInput.value.trim(),
        type_id: typeSelect.value,
        min_rent: minRentInput.value,
        max_rent: maxRentInput.value,
        status: vacantCheckbox.checked ? 'vacant' : '',
        sort: sortSelect.value,
        page: currentPage,
        limit: PAGE_SIZE
    };
}

function showMessage(text) {
    clear(listingGrid);
    listingGrid.append(el('p', { className: 'state-message', text }));
}

function goToPage(page) {
    currentPage = page;
    loadListings();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderPagination(page, total) {
    clear(pagination);

    const totalPages = Math.ceil(total / PAGE_SIZE);

    if (totalPages <= 1) {
        return;
    }

    const previous = el('button', {
        className: 'button button-secondary',
        text: 'Previous',
        attrs: { type: 'button' },
        on: { click: () => goToPage(page - 1) }
    });

    const next = el('button', {
        className: 'button button-secondary',
        text: 'Next',
        attrs: { type: 'button' },
        on: { click: () => goToPage(page + 1) }
    });

    previous.disabled = page <= 1;
    next.disabled = page >= totalPages;

    pagination.append(
        previous,
        el('span', { className: 'page-info', text: `Page ${page} of ${totalPages}` }),
        next
    );
}

async function loadListings() {
    resultsSummary.textContent = 'Loading listings...';
    showSkeleton(listingGrid, { count: 6, variant: 'listing' });

    try {
        const result = await fetchListings(readFilters());

        clear(listingGrid);
        clear(pagination);

        if (result.data.length === 0) {
            resultsSummary.textContent = 'No listings found';
            showMessage('No listings match your search. Try changing or clearing the filters.');
            return;
        }

        resultsSummary.textContent = `${result.total} listing${result.total === 1 ? '' : 's'} found`;

        for (const listing of result.data) {
            listingGrid.append(createListingCard(listing));
        }

        renderPagination(result.page, result.total);
    } catch (error) {
        resultsSummary.textContent = '';
        showMessage(error.message);
    }
}

async function loadListingTypes() {
    try {
        const types = await fetchListingTypes();

        for (const type of types) {
            typeSelect.append(el('option', { text: type.name, attrs: { value: type.id } }));
        }
    } catch (error) {

    }
}

filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    currentPage = 1;
    loadListings();
});

resetButton.addEventListener('click', () => {
    filterForm.reset();
    currentPage = 1;
    loadListings();
});

renderNavbar();
loadListingTypes();
loadListings();