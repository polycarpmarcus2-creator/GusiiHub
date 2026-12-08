export function addPasswordToggle(input) {
    if (!input || input.type !== 'password') return;

    const wrapper = document.createElement('div');
    wrapper.className = 'password-input-wrap';
    input.parentNode.insertBefore(wrapper, input);
    wrapper.append(input);

    const button = document.createElement('button');
    button.className = 'password-toggle';
    button.type = 'button';
    button.setAttribute('aria-label', 'Show password');
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', input.id);
    button.title = 'Show password';

    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-eye';
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);

    button.addEventListener('click', () => {
        const showPassword = input.type === 'password';
        input.type = showPassword ? 'text' : 'password';
        button.setAttribute('aria-pressed', String(showPassword));
        button.setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
        button.title = showPassword ? 'Hide password' : 'Show password';
        icon.className = `fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`;
        input.focus({ preventScroll: true });
    });

    wrapper.append(button);
}
