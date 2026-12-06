import { renderNavbar } from '../components/navbar.js';
import { requireRole } from './guard.js';

export async function startAdminPage() {
    renderNavbar();

    return requireRole(['admin'], 'This page is for admins only.');
}