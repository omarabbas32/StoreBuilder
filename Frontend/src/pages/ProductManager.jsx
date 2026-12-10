import { DEFAULT_CURRENCY, formatMoney } from '../utils/formatMoney';
import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, GripVertical, Save, ChevronLeft, ChevronRight } from "lucide-react";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import SortableProduct from '../components/dashboard/SortableProduct';
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import MultiImageUpload from "../components/ui/MultiImageUpload";
import PageLoader from "../components/ui/PageLoader";
import productService from "../services/productService";
import storeService from "../services/storeService";
import categoryService from "../services/categoryService";
import useAuthStore from "../store/authStore";
import { useToast } from "../components/ui/Toast";
import "../styles/empty-states.css";
import "./ProductManager.css";

const ProductManager = () => {
  const { store, setStore } = useAuthStore();
  const { success, error: showError } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [showForm, setShowForm] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [isSavingCurrency, setIsSavingCurrency] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const [editingProduct, setEditingProduct] = useState(null);
  const [imageCarousel, setImageCarousel] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    images: [],
    categoryId: "",
  });

  useEffect(() => {
    if (store?.id) {
      loadData(pagination.currentPage);
    }
  }, [store?.id, pagination.currentPage]);

  const loadData = async (page = 1) => {
    setLoading(true);
    const [productsResult, categoriesResult] = await Promise.all([
      productService.getProducts(store.id, page),
      categoryService.getAll(store.id)
    ]);

    if (productsResult.success) {
      // Backend returns { success: true, data: [], pagination: {} }
      setProducts(productsResult.data || []);
      if (productsResult.pagination) {
        setPagination({
          currentPage: productsResult.pagination.currentPage,
          totalPages: productsResult.pagination.pages
        });
      }
    }
    if (categoriesResult.success) {
      setCategories(categoriesResult.data || []);
    }
    setLoading(false);
  };

  const loadProducts = async () => {
    const result = await productService.getProducts(store.id, pagination.currentPage);
    if (result.success) {
      setProducts(result.data || []);
      if (result.pagination) {
        setPagination({
          currentPage: result.pagination.currentPage,
          totalPages: result.pagination.pages
        });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prepare data for submission
    const submissionData = {
      ...formData,
      categoryId: formData.categoryId || undefined,
      price: parseFloat(formData.price) || 0,
      stock: parseInt(formData.stock, 10) || 0,
      storeId: store?.id,
    };

    console.log("Submitting product data:", submissionData);

    const result = await productService.createProduct(submissionData);
    if (result.success) {
      setShowForm(false);
      setFormData({
        name: "",
        description: "",
        price: "",
        stock: "",
        images: [],
        categoryId: "",
      });
      success("Product created successfully!");
      loadProducts();
    } else {
      showError(result.error || "Failed to create product");
    }
  };

  const changeCurrency = async (event) => {
    const currency = event.target.value;
    setIsSavingCurrency(true);
    try {
      const result = await storeService.updateStore(store.id, { settings: { currency } });
      if (!result.success) {
        showError(result.error || "Failed to save store currency");
        return;
      }
      if (useAuthStore.getState().store?.id === store.id) setStore(result.data);
      success("Store currency updated");
    } finally {
      setIsSavingCurrency(false);
    }
  };

  const handleDelete = async (id) => {
    if (confirm("Are you sure you want to delete this product?")) {
      await productService.deleteProduct(id);
      loadProducts();
    }
  };

  const handleEditClick = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || "",
      description: product.description || "",
      price: product.price?.toString() || "",
      stock: product.stock?.toString() || "",
      images: product.images || [],
      categoryId: product.categoryId || product.category_id || "",
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    const submissionData = {
      ...formData,
      categoryId: formData.categoryId || null,
      price: parseFloat(formData.price) || 0,
      stock: parseInt(formData.stock, 10) || 0,
    };

    const result = await productService.updateProduct(editingProduct.id, submissionData);
    if (result.success) {
      setEditingProduct(null);
      setFormData({
        name: "",
        description: "",
        price: "",
        stock: "",
        images: [],
        categoryId: "",
      });
      success("Product updated successfully!");
      loadProducts();
    } else {
      showError(result.error || "Failed to update product");
    }
  };

  const closeEditModal = () => {
    setEditingProduct(null);
    setFormData({
      name: "",
      description: "",
      price: "",
      stock: "",
      images: [],
      categoryId: "",
    });
  };

  const nextImage = (productId, totalImages) => {
    const currentIndex = imageCarousel[productId] || 0;
    const nextIndex = (currentIndex + 1) % totalImages;
    setImageCarousel({ ...imageCarousel, [productId]: nextIndex });
  };

  const prevImage = (productId, totalImages) => {
    const currentIndex = imageCarousel[productId] || 0;
    const prevIndex = currentIndex === 0 ? totalImages - 1 : currentIndex - 1;
    setImageCarousel({ ...imageCarousel, [productId]: prevIndex });
  };

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id || isSavingOrder) return;
    setProducts(current => {
      const from = current.findIndex(product => product.id === active.id);
      const to = current.findIndex(product => product.id === over.id);
      return from < 0 || to < 0 ? current : arrayMove(current, from, to);
    });
    setIsReordering(true);
  };

  const saveOrder = async () => {
    if (isSavingOrder) return;
    setIsSavingOrder(true);
    try {
      const result = await productService.reorderProducts(products.map(product => product.id));
      if (result.success) {
        setIsReordering(false);
        success('Product order saved successfully!');
      } else {
        showError(result.error || 'Failed to save product order');
      }
    } catch {
      showError('Failed to save product order. Please try again.');
    } finally {
      setIsSavingOrder(false);
    }
  };

  if (!store) {
    return (
      <div className="product-manager">
        <Card>
          <p>Please select or create a store first to manage products.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="product-manager">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p className="text-muted">
            Manage your product catalog for {store.name}
          </p>
          <label className="product-currency-setting">
            Store currency
            <select
              value={store.settings?.currency || DEFAULT_CURRENCY}
              onChange={changeCurrency}
              disabled={isSavingCurrency}
            >
              <option value="USD">USD — US Dollar</option>
              <option value="EGP">EGP — Egyptian Pound</option>
              {store.settings?.currency && !["USD", "EGP"].includes(store.settings.currency) && (
                <option value={store.settings.currency}>{store.settings.currency}</option>
              )}
            </select>
          </label>
        </div>
        <div className="header-actions">
          {isReordering && (
            <Button
              variant="success"
              onClick={saveOrder}
              loading={isSavingOrder}
              className="save-order-btn"
            >
              <Save size={20} />
              Save New Order
            </Button>
          )}
          <Button
            className={showForm ? "" : "add-product-btn"}
            variant={showForm ? "secondary" : "primary"}
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? null : <Plus size={20} />}
            {showForm ? 'Cancel' : 'Add Product'}
          </Button>
        </div>
      </div>

      {isReordering && (
        <p className="product-reorder-notice" role="status">Order changed. Save your new order before switching pages.</p>
      )}

      {showForm && (
        <Card className="product-form">
          <h3>Create New Product</h3>
          <form onSubmit={handleSubmit}>
            <Input
              label="Product Name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
              fullWidth
            />
            <Input
              label="Description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              fullWidth
            />
            <div className="form-row">
              <Input
                label="Price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
                required
              />
              <Input
                label="Stock"
                type="number"
                value={formData.stock}
                onChange={(e) =>
                  setFormData({ ...formData, stock: e.target.value })
                }
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: "var(--space-4)" }}>
              <label className="input-label" style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '500', color: 'var(--text-color)' }}>Category</label>
              <select
                className="category-select"
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'white',
                  fontSize: '1rem'
                }}
              >
                <option value="">Select a category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div
              className="form-group"
              style={{ marginBottom: "var(--space-4)" }}
            >
              <MultiImageUpload
                storeId={store.id}
                label="Product Images"
                value={formData.images}
                onChange={(urls) => setFormData(previous => ({ ...previous, images: urls }))}
                maxImages={5}
              />
            </div>
            <div className="form-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Create Product</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="products-container">
        {loading ? (
          <PageLoader type="cards" />
        ) : products.length === 0 ? (
          <Card className="empty-state-card">
            <div className="empty-state-icon">📦</div>
            <h3>Your Product Catalog is Empty</h3>
            <p className="text-muted">
              Start building your inventory by adding your first product.
            </p>
            <Button onClick={() => setShowForm(true)} size="lg">
              <Plus size={20} />
              Add Your First Product
            </Button>
          </Card>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={products.map(product => product.id)} strategy={rectSortingStrategy}>
              <div className="products-list">
                  {products.map((product) => (
                    <SortableProduct key={product.id} id={product.id} disabled={isSavingOrder}>
                      {({ dragHandleProps }) => (
                          <Card className="product-card">
                            <button
                              type="button"
                              className="drag-handle"
                              {...dragHandleProps}
                              aria-label={`Reorder ${product.name}`}
                            >
                              <GripVertical size={20} />
                            </button>
                            <div className="product-image-preview">
                              {product.images && product.images.length > 0 ? (
                                <>
                                  <img
                                    src={product.images[imageCarousel[product.id] || 0]}
                                    alt={product.name}
                                    loading="lazy"
                                  />
                                  {product.images.length > 1 && (
                                    <>
                                      <button
                                        className="carousel-btn carousel-prev"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          prevImage(product.id, product.images.length);
                                        }}
                                        type="button"
                                      >
                                        <ChevronLeft size={18} />
                                      </button>
                                      <button
                                        className="carousel-btn carousel-next"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          nextImage(product.id, product.images.length);
                                        }}
                                        type="button"
                                      >
                                        <ChevronRight size={18} />
                                      </button>
                                      <div className="carousel-counter">
                                        {(imageCarousel[product.id] || 0) + 1} / {product.images.length}
                                      </div>
                                    </>
                                  )}
                                </>
                              ) : (
                                <div className="product-image-placeholder">
                                  <span>📷</span>
                                  <span>No Image</span>
                                </div>
                              )}
                            </div>
                            <div className="product-info">
                              <h3>{product.name}</h3>
                              <p className="text-muted">
                                {product.description}
                              </p>
                              <div className="product-meta">
                                <span className="product-price">
                                  {formatMoney(product.price, store?.settings?.currency)}
                                </span>
                                <span className="product-stock">
                                  Stock: {product.stock}
                                </span>
                                {product.category_id && (
                                  <span className="product-category-tag">
                                    {categories.find(c => c.id === product.category_id)?.name || 'Category'}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="product-actions">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEditClick(product)}
                                title="Edit product"
                              >
                                <Edit size={16} />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(product.id)}
                                title="Delete product"
                              >
                                <Trash2 size={16} />
                              </Button>
                            </div>
                          </Card>
                      )}
                    </SortableProduct>
                  ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="pagination-controls" style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '10px' }}>
          <Button
            variant="secondary"
            disabled={loading || isReordering || isSavingOrder || pagination.currentPage === 1}
            onClick={() => setPagination(prev => ({ ...prev, currentPage: prev.currentPage - 1 }))}
          >
            Previous
          </Button>
          <span style={{ alignSelf: 'center' }}>Page {pagination.currentPage} of {pagination.totalPages}</span>
          <Button
            variant="secondary"
            disabled={loading || isReordering || isSavingOrder || pagination.currentPage === pagination.totalPages}
            onClick={() => setPagination(prev => ({ ...prev, currentPage: prev.currentPage + 1 }))}
          >
            Next
          </Button>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="modal-overlay" onClick={closeEditModal}>
          <Card className="edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-product-title" onClick={event => event.stopPropagation()}>
            <div className="modal-header">
              <h2 id="edit-product-title">Edit Product</h2>
              <button
                className="modal-close"
                aria-label="Close product editor"
                onClick={closeEditModal}
                type="button"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="modal-form">
              <Input
                label="Product Name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
                fullWidth
              />
              <Input
                label="Description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                fullWidth
              />
              <div className="form-row">
                <Input
                  label="Price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  required
                />
                <Input
                  label="Stock"
                  type="number"
                  value={formData.stock}
                  onChange={(e) =>
                    setFormData({ ...formData, stock: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: "var(--space-4)" }}>
                <label className="input-label" style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '500', color: 'var(--text-color)' }}>Category</label>
                <select
                  className="category-select"
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'white',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">No category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: "var(--space-4)" }}>
                <MultiImageUpload
                  storeId={store.id}
                  label="Product Images"
                  value={formData.images}
                  onChange={(urls) => setFormData(previous => ({ ...previous, images: urls }))}
                  maxImages={5}
                />
              </div>
              <div className="form-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeEditModal}
                >
                  Cancel
                </Button>
                <Button type="submit">Update Product</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ProductManager;
