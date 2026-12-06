export function formatMoney(amount) {
    return `KSh ${Number(amount).toLocaleString('en-KE')}`;
}