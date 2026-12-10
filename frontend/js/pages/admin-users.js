import { fetchUsers, changeUserRole } from '../api/admin.api.js';
import { startAdminPage } from '../utils/adminPage.js';
import { renderPager } from '../components/pager.js';
import { showToast } from '../components/toast.js';
import { showConfirmDialog } from '../components/dialog.js';
import { getUser } from '../utils/storage.js';
import { el, clear } from '../utils/dom.js';
import { showSkeleton } from '../utils/skeleton.js';

const LIMIT = 15;
const ROLES = ['tenant', 'landlord', 'caretaker', 'admin'];

const filterForm = document.querySelector('.filter-row');
const searchInput = document.querySelector('.search-input');
const roleFilter = document.querySelector('.role-filter');
const listRoot = document.getElementById('user-list');
const pagerRoot = document.getElementById('user-pager');

let currentPage = 1;

async function updateRole(user, newRole, select) {
    if (!await showConfirmDialog({ title: 'Change account role?', message: `Change ${user.full_name} to ${newRole}?`, confirmText: 'Change role' })) {
        select.value = user.role;
        return;
    }

    try {
        await changeUserRole(user.id, newRole);
        showToast('Role updated', 'success');
        await loadUsers();
    } catch (error) {
        showToast(error.message, 'error');
        select.value = user.role;
    }
}

function createUserRow(user, myId) {
    const select = el('select', { className: 'role-select' }, ROLES.map((role) => el('option', {
        text: role,
        attrs: { value: role }
    })));

    select.value = user.role;
    select.disabled = user.id === myId;
    select.addEventListener('change', () => updateRole(user, select.value, select));

    return el('div', { className: 'listing-row' }, [
        el('div', { className: 'listing-row-info' }, [
            el('h3', { className: 'listing-row-title', text: user.full_name }),
            el('p', { className: 'card-meta', text: `${user.email}${user.phone ? ' · ' + user.phone : ''}` })
        ]),
        select
    ]);
}

async function loadUsers() {
    showSkeleton(listRoot, { count: 4, variant: 'row' });
    try {
        const result = await fetchUsers({
            search: searchInput.value.trim(),
            role: roleFilter.value,
            page: currentPage,
            limit: LIMIT
        });

        const me = getUser();

        clear(listRoot);

        if (result.data.length === 0) {
            listRoot.append(el('p', { className: 'state-message', text: 'No users match.' }));
        } else {
            listRoot.append(...result.data.map((user) => createUserRow(user, me ? me.id : null)));
        }

        renderPager(pagerRoot, result.page, result.total, LIMIT, (page) => {
            currentPage = page;
            loadUsers();
        });
    } catch (error) {
        clear(listRoot);
        listRoot.append(el('p', { className: 'state-message', text: error.message }));
    }
}

filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    currentPage = 1;
    loadUsers();
});

async function init() {
    const user = await startAdminPage();

    if (user) {
        loadUsers();
    }
}

init();
