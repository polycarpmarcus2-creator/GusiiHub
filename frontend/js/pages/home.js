import { fetchListings, fetchListingTypes, interpretListingSearch } from '../api/listings.api.js';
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
const aiSearchForm = document.getElementById('ai-search-form');
const aiSearchPrompt = document.getElementById('ai-search-prompt');
const aiSearchButton = document.getElementById('ai-search-button');
const aiSearchStatus = document.getElementById('ai-search-status');
const resultsSummary = document.getElementById('results-summary');
const listingGrid = document.getElementById('listing-grid');
const pagination = document.getElementById('pagination');
const hero = document.querySelector('.hero');
const heroPhotos = [
    new URL('../../assets/images/Kisii University Main Campus_ Visitor Highlights &___.jpg', import.meta.url).href,
    new URL('../../assets/images/kisii university.jpg', import.meta.url).href,
    new URL('../../assets/images/Rooftop kisii university Information and Communication_.jpg', import.meta.url).href,
    new URL('../../assets/images/I  ❤️ Kisii.jpg', import.meta.url).href,
    'https://apply.kisiipoly.ac.ke/sites/default/files/inline-images/gate.png',
    new URL('../../assets/images/1055531231427833545.jpg', import.meta.url).href,
    new URL('../../assets/images/🌄.jpg', import.meta.url).href,
    new URL('../../assets/images/744149538477379050.jpg', import.meta.url).href
];

function startHeroPhotoRotation() {
    if (!hero || !heroPhotos.length) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let activeImage = null;
    let photoIndex = 0;
    let changing = false;

    const displayPhoto = async (index) => {
        const image = new Image();
        image.className = 'hero-photo';
        image.alt = '';
        image.setAttribute('aria-hidden', 'true');
        image.decoding = 'async';
        image.src = heroPhotos[index];
        try {
            await image.decode();
        } catch {
            return false;
        }

        const previousImage = activeImage;
        hero.append(image);
        requestAnimationFrame(() => image.classList.add('is-visible'));
        activeImage = image;
        photoIndex = index;
        if (previousImage) {
            previousImage.classList.remove('is-visible');
            window.setTimeout(() => previousImage.remove(), reducedMotion ? 0 : 950);
        }
        return true;
    };

    displayPhoto(0);
    if (!reducedMotion && heroPhotos.length > 1) {
        window.setInterval(async () => {
            if (changing) return;
            changing = true;
            await displayPhoto((photoIndex + 1) % heroPhotos.length);
            changing = false;
        }, 6500);
    }
}

let currentPage = 1;
let aiExtraFilters = {};
let aiStatusFilter = null;
let listingTypesPromise = Promise.resolve();

function readFilters() {
    return {
        area: areaInput.value.trim(),
        type_id: typeSelect.value,
        min_rent: minRentInput.value,
        max_rent: maxRentInput.value,
        status: vacantCheckbox.checked ? 'vacant' : (aiStatusFilter === 'occupied' ? 'occupied' : ''),
        ...aiExtraFilters,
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

function applyAiFilters(filters) {
    const aiArea = filters.area || '';
    const matchedArea = Array.from(areaInput.options).find(option => option.value.toLowerCase() === aiArea.toLowerCase());
    if (aiArea && !matchedArea) {
        const option = new Option(aiArea, aiArea);
        option.dataset.aiArea = 'true';
        areaInput.add(option);
    }
    areaInput.value = matchedArea?.value || aiArea;
    typeSelect.value = filters.type_id ? String(filters.type_id) : '';
    minRentInput.value = filters.min_rent ?? '';
    maxRentInput.value = filters.max_rent ?? '';
    sortSelect.value = filters.sort || 'newest';
    aiStatusFilter = filters.status || null;
    vacantCheckbox.checked = filters.status === 'vacant';

    aiExtraFilters = {};
    if (filters.amenity_ids?.length) aiExtraFilters.amenity_ids = filters.amenity_ids.join(',');
    if (filters.water_included !== null) aiExtraFilters.water_included = String(filters.water_included);
    if (filters.electricity_included !== null) aiExtraFilters.electricity_included = String(filters.electricity_included);
    if (filters.reference_point_id) aiExtraFilters.ref_point_id = filters.reference_point_id;
    if (filters.max_distance_km !== null && filters.reference_point_id) aiExtraFilters.max_distance_km = filters.max_distance_km;
}

async function searchWithAi(event) {
    event.preventDefault();
    const prompt = aiSearchPrompt.value.trim();
    if (!prompt) return;

    aiSearchButton.disabled = true;
    aiSearchButton.setAttribute('aria-busy', 'true');
    aiSearchStatus.dataset.state = 'loading';
    aiSearchStatus.textContent = 'Reading your request and matching it to the available filters…';

    try {
        const result = await interpretListingSearch(prompt);
        await listingTypesPromise;
        applyAiFilters(result.filters);
        aiSearchStatus.dataset.state = 'success';
        aiSearchStatus.textContent = `I understood: ${result.summary}. You can adjust the filters below.`;
        currentPage = 1;
        await loadListings();
    } catch (error) {
        aiSearchStatus.dataset.state = 'error';
        aiSearchStatus.textContent = error.message;
    } finally {
        aiSearchButton.disabled = false;
        aiSearchButton.removeAttribute('aria-busy');
    }
}

filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    currentPage = 1;
    loadListings();
});

aiSearchForm.addEventListener('submit', searchWithAi);

resetButton.addEventListener('click', () => {
    filterForm.reset();
    areaInput.querySelectorAll('option[data-ai-area="true"]').forEach(option => option.remove());
    aiSearchForm.reset();
    aiExtraFilters = {};
    aiStatusFilter = null;
    aiSearchStatus.textContent = '';
    aiSearchStatus.removeAttribute('data-state');
    currentPage = 1;
    loadListings();
});

renderNavbar();
startHeroPhotoRotation();
listingTypesPromise = loadListingTypes();
loadListings();
