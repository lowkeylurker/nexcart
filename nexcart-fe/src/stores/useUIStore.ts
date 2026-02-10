import { create } from 'zustand'

// -----------------------------
// Types
// -----------------------------
type ModalType = 'logout' | 'deleteAccount' | 'productVariant' | null

interface UIState {
  // Sidebar state
  isSidebarOpen: boolean
  // Cart drawer state
  isCartDrawerOpen: boolean
  // Search overlay state
  isSearchOverlayOpen: boolean
  // Active modal
  activeModal: ModalType
  // Dropdown states
  isUserMenuOpen: boolean
}

interface UIActions {
  // Sidebar actions
  openSidebar: () => void
  closeSidebar: () => void
  toggleSidebar: () => void
  // Cart drawer actions
  openCartDrawer: () => void
  closeCartDrawer: () => void
  toggleCartDrawer: () => void
  // Search overlay actions
  openSearchOverlay: () => void
  closeSearchOverlay: () => void
  // Modal actions
  openModal: (modal: ModalType) => void
  closeModal: () => void
  // User menu actions
  setUserMenuOpen: (open: boolean) => void
}

// -----------------------------
// Store
// -----------------------------
export const useUIStore = create<UIState & UIActions>((set) => ({
  // Initial state
  isSidebarOpen: false,
  isCartDrawerOpen: false,
  isSearchOverlayOpen: false,
  activeModal: null,
  isUserMenuOpen: false,

  // Sidebar actions
  openSidebar: () => set({ isSidebarOpen: true }),
  closeSidebar: () => set({ isSidebarOpen: false }),
  toggleSidebar: () =>
    set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),

  // Cart drawer actions
  openCartDrawer: () => set({ isCartDrawerOpen: true }),
  closeCartDrawer: () => set({ isCartDrawerOpen: false }),
  toggleCartDrawer: () =>
    set((state) => ({ isCartDrawerOpen: !state.isCartDrawerOpen })),

  // Search overlay actions
  openSearchOverlay: () => {
    set({ isSearchOverlayOpen: true })
    document.body.style.overflow = 'hidden'
  },
  closeSearchOverlay: () => {
    set({ isSearchOverlayOpen: false })
    document.body.style.overflow = 'auto'
  },

  // Modal actions
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),

  // User menu actions
  setUserMenuOpen: (open) => set({ isUserMenuOpen: open })
}))
