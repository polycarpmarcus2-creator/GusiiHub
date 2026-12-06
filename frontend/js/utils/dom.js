export function el(tag, options = {}, children = []) {
    const element = document.createElement(tag);

    if (options.className) {
        element.className = options.className;
    }

    if (options.text !== undefined) {
        element.textContent = options.text;
    }

    if (options.attrs) {
        for (const [name, value] of Object.entries(options.attrs)) {
            element.setAttribute(name, value);
        }
    }

    if (options.on) {
        for (const [eventName, handler] of Object.entries(options.on)) {
            element.addEventListener(eventName, handler);
        }
    }

    for (const child of children) {
        if (child !== null && child !== undefined) {
            element.append(child);
        }
    }

    return element;
}

export function clear(element) {
    element.replaceChildren();
}