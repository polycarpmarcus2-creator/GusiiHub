export function showSkeleton(root, { count = 3, variant = 'card' } = {}) {
    if (!root) return;
    root.replaceChildren();
    const grid = document.createElement('div');
    grid.className = `skeleton-grid skeleton-grid-${variant}`;
    grid.setAttribute('aria-label', 'Loading content');
    grid.setAttribute('aria-busy', 'true');
    for (let index = 0; index < count; index++) {
        const card = document.createElement('div');
        card.className = 'skeleton-card';
        card.setAttribute('aria-hidden', 'true');
        if (variant === 'listing' || variant === 'property') {
            const image = document.createElement('div');
            image.className = 'skeleton-block skeleton-photo';
            card.append(image);
        }
        const title = document.createElement('div');
        title.className = 'skeleton-block skeleton-line skeleton-line-title';
        const line = document.createElement('div');
        line.className = 'skeleton-block skeleton-line';
        const shortLine = document.createElement('div');
        shortLine.className = 'skeleton-block skeleton-line skeleton-line-short';
        card.append(title, line, shortLine);
        if (variant === 'property' || variant === 'row') {
            const extra = document.createElement('div');
            extra.className = 'skeleton-block skeleton-line';
            card.append(extra);
        }
        grid.append(card);
    }
    root.append(grid);
}
