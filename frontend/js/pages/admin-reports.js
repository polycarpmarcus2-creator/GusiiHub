import { fetchReports, resolveReport } from '../api/admin.api.js';
import { startAdminPage } from '../utils/adminPage.js';
import { renderPager } from '../components/pager.js';
import { showToast } from '../components/toast.js';
import { showPromptDialog } from '../components/dialog.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';

const LIMIT = 10;

const filterSelect = document.querySelector('.status-filter');
const listRoot = document.getElementById('report-list');
const pagerRoot = document.getElementById('report-pager');

let currentPage = 1;

const CHIP_CLASSES = {
    open: 'chip chip-pending',
    resolved: 'chip chip-verified',
    dismissed: 'chip chip-muted'
};

async function closeReport(report, status) {
    const answer = await showPromptDialog({ title: status === 'resolved' ? 'Resolve this report?' : 'Dismiss this report?', message: 'Add an optional note for the report record.', confirmText: status === 'resolved' ? 'Resolve report' : 'Dismiss report', multiline: true, placeholder: 'Optional note' });

    if (answer === null) {
        return;
    }

    try {
        await resolveReport(report.id, status, answer.trim() || undefined);
        showToast(`Report ${status}`, 'success');
        await loadReports();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function createReportCard(report) {
    const target = report.listing_id
        ? el('a', {
            className: 'contact-link',
            text: `Listing: ${report.listing_title || '#' + report.listing_id}`,
            attrs: { href: `listing.html?id=${report.listing_id}` }
        })
        : el('span', { text: `Property: ${report.property_name || '#' + report.property_id}` });

    const children = [
        el('div', { className: 'property-card-top' }, [
            el('h3', { className: 'property-name', text: report.reason }),
            el('span', { className: CHIP_CLASSES[report.status], text: report.status })
        ]),
        el('p', { className: 'card-meta' }, [target]),
        el('p', { className: 'card-meta', text: `Reported by ${report.reporter_name}` }),
        report.details ? el('p', { text: report.details }) : null,
        report.admin_note ? el('p', { className: 'card-meta', text: `Your note: ${report.admin_note}` }) : null
    ];

    if (report.status === 'open') {
        children.push(el('div', { className: 'card-actions' }, [
            el('button', {
                className: 'button',
                text: 'Resolve',
                attrs: { type: 'button' },
                on: { click: () => closeReport(report, 'resolved') }
            }),
            el('button', {
                className: 'button button-secondary',
                text: 'Dismiss',
                attrs: { type: 'button' },
                on: { click: () => closeReport(report, 'dismissed') }
            })
        ]));
    }

    return el('div', { className: 'property-card' }, children);
}

async function loadReports() {
    showSkeleton(listRoot, { count: 3, variant: 'row' });
    try {
        const result = await fetchReports({ status: filterSelect.value, page: currentPage, limit: LIMIT });

        clear(listRoot);

        if (result.data.length === 0) {
            listRoot.append(el('p', { className: 'state-message', text: 'No reports here.' }));
        } else {
            listRoot.append(el('div', { className: 'stack' }, result.data.map(createReportCard)));
        }

        renderPager(pagerRoot, result.page, result.total, LIMIT, (page) => {
            currentPage = page;
            loadReports();
        });
    } catch (error) {
        clear(listRoot);
        listRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

filterSelect.addEventListener('change', () => {
    currentPage = 1;
    loadReports();
});

async function init() {
    const user = await startAdminPage();

    if (user) {
        loadReports();
    }
}

init();
