import { el, clear } from '../utils/dom.js';

export function renderPager(container, page, total, limit, onPage) {
    clear(container);

    const totalPages = Math.ceil(total / limit);

    if (totalPages <= 1) {
        return;
    }

    const previous = el('button', {
        className: 'button button-secondary',
        text: 'Previous',
        attrs: { type: 'button' },
        on: { click: () => onPage(page - 1) }
    });

    const next = el('button', {
        className: 'button button-secondary',
        text: 'Next',
        attrs: { type: 'button' },
        on: { click: () => onPage(page + 1) }
    });

    previous.disabled = page <= 1;
    next.disabled = page >= totalPages;

    container.append(previous, el('span', { className: 'page-info', text: `Page ${page} of ${totalPages}` }), next);
}