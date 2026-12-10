import { el } from '../utils/dom.js';

let dialogSequence = 0;

function openDialog({ title, message, confirmText = 'Continue', cancelText = 'Cancel', danger = false, prompt = false, defaultValue = '', placeholder = '', maxLength = 1000, multiline = false, selectValue = false }) {
    return new Promise(resolve => {
        const id = ++dialogSequence;
        const titleId = `gusii-dialog-title-${id}`;
        const messageId = `gusii-dialog-message-${id}`;
        const dialog = el('dialog', {
            className: 'gusii-dialog',
            attrs: { 'aria-labelledby': titleId, 'aria-describedby': messageId }
        });
        const input = prompt
            ? el(multiline ? 'textarea' : 'input', {
                className: 'gusii-dialog-input',
                attrs: { maxlength: String(maxLength), placeholder, 'aria-label': title }
            })
            : null;
        if (input) input.value = defaultValue;

        const cancelButton = el('button', {
            className: 'button button-secondary',
            text: cancelText,
            attrs: { type: 'button' }
        });
        const confirmButton = el('button', {
            className: `button ${danger ? 'button-danger' : ''}`.trim(),
            text: confirmText,
            attrs: { type: 'submit', form: `gusii-dialog-form-${id}` }
        });
        const actions = el('div', { className: 'gusii-dialog-actions' }, [cancelButton, confirmButton]);
        const content = [
            el('div', { className: `gusii-dialog-icon${danger ? ' is-danger' : ''}` }, [el('i', { className: `fa-solid ${danger ? 'fa-triangle-exclamation' : 'fa-circle-question'}`, attrs: { 'aria-hidden': 'true' } })]),
            el('h2', { className: 'gusii-dialog-title', text: title, attrs: { id: titleId } }),
            el('p', { className: 'gusii-dialog-message', text: message, attrs: { id: messageId } })
        ];
        if (input) content.push(input);
        const form = el('form', { className: 'gusii-dialog-card', attrs: { id: `gusii-dialog-form-${id}`, method: 'dialog' } }, [...content, actions]);
        dialog.append(form);

        let settled = false;
        const settle = value => {
            if (settled) return;
            settled = true;
            if (dialog.open) dialog.close();
            dialog.remove();
            resolve(value);
        };

        cancelButton.addEventListener('click', () => settle(prompt ? null : false));
        form.addEventListener('submit', event => {
            event.preventDefault();
            settle(prompt ? input.value : true);
        });
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            settle(prompt ? null : false);
        });
        dialog.addEventListener('click', event => {
            if (event.target === dialog) settle(prompt ? null : false);
        });
        dialog.addEventListener('close', () => settle(prompt ? null : false));

        document.body.append(dialog);
        dialog.showModal();
        if (input) {
            input.focus();
            if (selectValue && !multiline) input.select();
        } else cancelButton.focus();
    });
}

export function showConfirmDialog(options) {
    return openDialog(options);
}

export function showPromptDialog(options) {
    return openDialog({ ...options, prompt: true });
}
