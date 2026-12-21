import React, { useState, useEffect } from 'react';
import PremiumImage from "./PremiumImage";
import { Link } from 'react-router-dom';
import { Product, Order, Coupon } from '../types';
import { 
  Database, Tag, Package, ShoppingBag, Check, X, ShieldCheck, 
  ArrowRight, FileText, TrendingUp, Sparkles, Plus, Clock, Search, Send, Loader2, Trash2
} from 'lucide-react';
import { apiUrl, resolveMediaUrl } from '../config/api';

interface AdminPortalProps {
  onProductCreated: () => void;
  allProducts: Product[];
}

export default function AdminPortal({ onProductCreated, allProducts }: AdminPortalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'coupons' | 'schema' | 'marketing'>('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  
  // Product Creation state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Hoodies');
  const [newPrice, setNewPrice] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAdditionalInfo, setNewAdditionalInfo] = useState('');
  const [newPatternUrl, setNewPatternUrl] = useState('');
  const [newColors, setNewColors] = useState('Core Black, Chalk White, Forest Ivy');
  const [newColorHexes, setNewColorHexes] = useState<Record<string, string>>({});
  const [newSizes, setNewSizes] = useState('S, M, L, XL, XXL');
  const [newIsCustomizable, setNewIsCustomizable] = useState(false);
  const [newQuantity, setNewQuantity] = useState('50');
  const [newColorQuantities, setNewColorQuantities] = useState<Record<string, string>>({});
  const [newGalleryImages, setNewGalleryImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<{url: string, color: string}[]>([
    { url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop', color: 'Core Black' },
    { url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=600&auto=format&fit=crop', color: 'Chalk White' }
  ]);
  const [tempImageUrl, setTempImageUrl] = useState('');
  const [tempImageColor, setTempImageColor] = useState('Core Black');
  const [productCreationSuccess, setProductCreationSuccess] = useState(false);
  const [productCreationError, setProductCreationError] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [imagesToDeleteUponSave, setImagesToDeleteUponSave] = useState<string[]>([]);
  
  const [editNewImages, setEditNewImages] = useState<{url: string; color: string}[]>([]);
  const [editTempImageUrl, setEditTempImageUrl] = useState('');
  const [editTempImageColor, setEditTempImageColor] = useState('Core Black');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Drag and drop state
  const [draggedGalleryIdx, setDraggedGalleryIdx] = useState<number | null>(null);
  const [draggedImageItem, setDraggedImageItem] = useState<{ color: string, localIdx: number, isEdit: boolean } | null>(null);

  // Coupon Creation state
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'Percentage' | 'FixedAmount'>('Percentage');
  const [newCouponVal, setNewCouponVal] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [couponError, setCouponError] = useState('');

  // Marketing Email state
  const [marketingSubject, setMarketingSubject] = useState('');
  const [marketingMessage, setMarketingMessage] = useState('');
  const [marketingStatus, setMarketingStatus] = useState('');
  const [marketingError, setMarketingError] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Sstatus edit tracking
  const [trackingNumberInput, setTrackingNumberInput] = useState<{ [key: string]: string }>({});

  const [productPositions, setProductPositions] = useState<Record<string, number>>({});
  const [isSavingPositions, setIsSavingPositions] = useState(false);
  const [positionsSaveSuccess, setPositionsSaveSuccess] = useState(false);

  // Helper to force download of cross-origin S3 URLs
  const forceDownload = async (url: string, filename: string) => {
    const resolvedUrl = resolveMediaUrl(url);
    try {
      const response = await fetch(resolvedUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Download failed", error);
      window.open(resolvedUrl, '_blank');
    }
  };

  // Fetch orders, coupons instantly when requested
  const fetchAdminData = async () => {
    try {
      const ordRes = await fetch(apiUrl('/api/orders'));
      if (ordRes.ok) {
        const contentType = ordRes.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const ordData = await ordRes.json();
          setOrders(ordData);
        } else {
          console.warn('Expected JSON from /api/orders but got', contentType);
        }
      }

      const cpnRes = await fetch(apiUrl('/api/coupons'));
      if (cpnRes.ok) {
        const contentType = cpnRes.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const cpnData = await cpnRes.json();
          setCoupons(cpnData);
        } else {
          console.warn('Expected JSON from /api/coupons but got', contentType);
        }
      }
    } catch (err) {
      // Silently ignore fetch errors during polling as they often occur when the dev server is restarting
      console.warn("Admin data polling interrupted (server might be restarting).");
    }
  };

  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(fetchAdminData, 6000); // Poll orders list periodically
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const initialPositions: Record<string, number> = {};
    allProducts.forEach((p, idx) => {
      initialPositions[p.id] = p.position ?? idx;
    });
    setProductPositions(initialPositions);
  }, [allProducts]);

  const handleSavePositions = async () => {
    setIsSavingPositions(true);
    setPositionsSaveSuccess(false);
    try {
      const res = await fetch(apiUrl('/api/products/positions'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ positions: productPositions }),
      });
      if (res.ok) {
        setPositionsSaveSuccess(true);
        if (onProductCreated) onProductCreated();
        setTimeout(() => setPositionsSaveSuccess(false), 3000);
      } else {
        alert('Failed to save positions');
      }
    } catch (e) {
      alert('Error saving positions');
    } finally {
      setIsSavingPositions(false);
    }
  };

  // Handler to update an order's status or verify payment
  const handleUpdateOrderStatus = async (orderId: string, status: string, isPaid?: boolean) => {
    try {
      const updatePayload: any = { status };
      if (isPaid !== undefined) {
        updatePayload.paymentVerified = isPaid;
      }
      
      const tracking = trackingNumberInput[orderId];
      if (tracking) {
        updatePayload.trackingNumber = tracking;
      }

      const res = await fetch(apiUrl(`/api/orders/${orderId}/status`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload)
      });

      if (res.ok) {
        // Clear tracking number input
        setTrackingNumberInput(prev => ({ ...prev, [orderId]: '' }));
        fetchAdminData();
      }
    } catch (err) {
      console.error("Error shifting order status", err);
    }
  };

  // Handler to create product
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading || isSaving) return;
    setProductCreationSuccess(false);
    setProductCreationError('');
    setIsSaving(true);

    if (!newTitle || !newPrice) {
      setProductCreationError('Please define Product Title and Base Price.');
      setIsSaving(false);
      return;
    }

    try {
      const colorImagesMap: Record<string, string[]> = {};
      newImages.forEach(img => {
        if (!colorImagesMap[img.color]) {
          colorImagesMap[img.color] = [];
        }
        if (img.url) colorImagesMap[img.color].push(img.url);
      });

      const finalColorHexes = { ...newColorHexes };
      newColors.split(',').map(c => c.trim()).filter(Boolean).forEach(color => {
        if (!finalColorHexes[color]) {
          finalColorHexes[color] = '#ffffff';
        }
      });

      const colorsList = newColors.split(',').map(c => c.trim()).filter(Boolean);
      let quantityValue = newQuantity === '' ? 50 : Number(newQuantity);
      const parsedColorQuantities: Record<string, number> = {};

      if (colorsList.length > 0) {
        let total = 0;
        colorsList.forEach(color => {
          const qtyStr = newColorQuantities[color];
          const val = qtyStr === undefined || qtyStr === '' ? 50 : Number(qtyStr);
          parsedColorQuantities[color] = val;
          total += val;
        });
        quantityValue = total;
      }

      const payload = {
        name: newTitle,
        category: newCategory,
        price: Number(newPrice),
        description: newDesc,
        additionalInfo: newAdditionalInfo,
        patternUrl: newPatternUrl || '',
        images: newImages.map(img => img.url).filter(Boolean),
        galleryImages: newGalleryImages.filter(Boolean),
        colorImages: colorImagesMap,
        colorHexes: finalColorHexes,
        colors: colorsList,
        sizes: newSizes.split(',').map(s => s.trim()),
        isCustomizable: newIsCustomizable,
        quantity: quantityValue,
        colorQuantity: parsedColorQuantities
      };

      const res = await fetch(apiUrl('/api/products'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setProductCreationSuccess(true);
        setNewTitle('');
        setNewPrice('');
        setNewDesc('');
        setNewAdditionalInfo('');
        setNewGalleryImages([]);
        setNewImages([
          { url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop', color: 'Core Black' },
          { url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=600&auto=format&fit=crop', color: 'Chalk White' }
        ]);
        // To show the success message for a bit before clearing if they want, we can leave success true
        onProductCreated();
        setTimeout(() => setProductCreationSuccess(false), 3000);
      } else {
        const errData = await res.json();
        setProductCreationError(errData.error || 'Server rejected product submission');
      }
    } catch (err: any) {
      setProductCreationError(err.message || 'Error occurred connecting to products service.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleProductAvailability = async (productId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(apiUrl(`/api/products/${productId}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ available: !currentStatus })
      });
      if (res.ok) {
        onProductCreated(); // Refresh products
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    // Note: window.confirm removed for iframe compatibility.
    try {
      const productToDelete = allProducts.find(p => p.id === productId);
      const res = await fetch(apiUrl(`/api/products/${productId}`), {
        method: 'DELETE',
      });
      if (res.ok) {
        if (productToDelete) {
          const urlsToDelete = new Set<string>();
          if (productToDelete.images) productToDelete.images.forEach(u => urlsToDelete.add(u));
          if (productToDelete.galleryImages) productToDelete.galleryImages.forEach(u => urlsToDelete.add(u));
          if (productToDelete.colorImages) {
             Object.values(productToDelete.colorImages).forEach(urls => urls.forEach(u => urlsToDelete.add(u)));
          }
          Array.from(urlsToDelete).forEach(url => {
             removeImageFromServer(url);
          });
        }
        onProductCreated(); // Refresh products
      } else {
        const data = await res.json();
        setProductCreationError(data.error || 'Failed to delete product');
      }
    } catch (err) {
      console.error(err);
      setProductCreationError('Error occurred while deleting product.');
    }
  };

  const startEditingProduct = (product: Product) => {
    setEditingProduct(product);
    const convertedImages: {url: string; color: string}[] = [];
    if (product.colorImages && Object.keys(product.colorImages).length > 0) {
      Object.entries(product.colorImages).forEach(([color, urls]) => {
        urls.forEach(url => convertedImages.push({url, color}));
      });
    } else if (product.images) {
      product.images.forEach(url => convertedImages.push({url, color: 'Core Black'}));
    }
    setEditNewImages(convertedImages);
    setEditTempImageUrl('');
    setEditTempImageColor(product.colors && product.colors.length > 0 ? product.colors[0] : 'Core Black');
    setImagesToDeleteUponSave([]);
  };

  const handleCancelEdit = async () => {
    if (!editingProduct) return;
    const originalProduct = allProducts.find((p: any) => p.id === editingProduct.id);
    const originalImageUrls = [
      ...(originalProduct?.images || []),
      ...(originalProduct?.galleryImages || []),
      ...Object.values(originalProduct?.colorImages || {}).flat()
    ];
    for (const img of editNewImages) {
      if (!originalImageUrls.includes(img.url)) {
        await removeImageFromServer(img.url);
      }
    }
    if (editingProduct.galleryImages) {
      for (const img of editingProduct.galleryImages) {
        if (!originalImageUrls.includes(img)) {
          await removeImageFromServer(img);
        }
      }
    }
    setImagesToDeleteUponSave([]);
    setEditingProduct(null);
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading || isSaving) return;
    if (!editingProduct) return;
    setIsSaving(true);
    setProductCreationError('');
    try {
      const colorImagesMap: Record<string, string[]> = {};
      editNewImages.forEach(img => {
        if (!colorImagesMap[img.color]) {
          colorImagesMap[img.color] = [];
        }
        if (img.url) colorImagesMap[img.color].push(img.url);
      });

      const finalColorHexes = { ...(editingProduct.colorHexes || {}) };
      const editingColorsList = editingProduct.colors || [];
      editingColorsList.forEach(color => {
        if (!finalColorHexes[color]) {
          finalColorHexes[color] = '#ffffff';
        }
      });

      let finalQuantity = editingProduct.quantity !== undefined ? Number(editingProduct.quantity) : 50;
      let finalColorQuantities = editingProduct.colorQuantity || {};

      if (editingColorsList.length > 0) {
        let total = 0;
        editingColorsList.forEach(color => {
          if (finalColorQuantities[color] === undefined || String(finalColorQuantities[color]) === '') {
            finalColorQuantities[color] = 50;
          }
          total += Number(finalColorQuantities[color] || 0);
        });
        finalQuantity = total;
      }

      const payload = {
        name: editingProduct.name,
        category: editingProduct.category,
        price: Number(editingProduct.price),
        description: editingProduct.description,
        additionalInfo: editingProduct.additionalInfo,
        patternUrl: editingProduct.patternUrl || '',
        isCustomizable: editingProduct.isCustomizable,
        images: editNewImages.map(img => img.url).filter(Boolean),
        galleryImages: editingProduct.galleryImages || [],
        colorImages: colorImagesMap,
        colorHexes: finalColorHexes,
        colors: editingColorsList,
        sizes: editingProduct.sizes,
        quantity: finalQuantity,
        colorQuantity: finalColorQuantities
      };

      const res = await fetch(apiUrl(`/api/products/${editingProduct.id}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        for (const url of imagesToDeleteUponSave) {
          await removeImageFromServer(url);
        }
        setImagesToDeleteUponSave([]);
        setEditingProduct(null);
        onProductCreated();
      } else {
        const errData = await res.json();
        setProductCreationError(errData.error || 'Server rejected product update');
      }
    } catch (err: any) {
      setProductCreationError(err.message || 'Error occurred updating product.');
    } finally {
      setIsSaving(false);
    }
  };

  // File upload handler
  const handleSlotFileUpload = async (color: string, slotIndex: number, files: FileList | null, isEditMode: boolean) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    
    const uploadPromises = Array.from(files).map(file => {
      return new Promise<{url: string, color: string}>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64String = reader.result as string;
          try {
            const res = await fetch(apiUrl('/api/upload'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ base64: base64String, fileName: file.name })
            });
            const data = await res.json();
            if (data.imageUrl) {
              resolve({ url: data.imageUrl, color: color });
            } else {
              resolve({ url: '', color: color });
            }
          } catch (err) {
            console.error("Upload failed", err);
            resolve({ url: '', color: color });
          }
        };
        reader.readAsDataURL(file);
      });
    });
    
    const results = await Promise.all(uploadPromises);
    const successfulUploads = results.filter(r => r.url !== '');
    
    if (successfulUploads.length > 0) {
      const setImagesState = isEditMode ? setEditNewImages : setNewImages;
      setImagesState(prev => {
        let colorImgs = prev.filter(img => img.color === color);
        const otherImgs = prev.filter(img => img.color !== color);
        
        while (colorImgs.length <= slotIndex) {
           colorImgs.push({ url: '', color: color });
        }
        
        colorImgs[slotIndex] = successfulUploads[0];
        
        for (let i = 1; i < successfulUploads.length; i++) {
          colorImgs.push(successfulUploads[i]);
        }
        
        return [...otherImgs, ...colorImgs];
      });
    }
    setIsUploading(false);
  };

  const handlePatternFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setIsUploading(true);
      const file = files[0];
      const reader = new FileReader();
      reader.onloadend = async () => {
         const base64String = reader.result as string;
         try {
           const res = await fetch(apiUrl('/api/upload'), {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ base64: base64String, fileName: file.name })
           });
           const data = await res.json();
           if (data.imageUrl) {
             if (isEdit && editingProduct) {
               setEditingProduct({ ...editingProduct, patternUrl: data.imageUrl });
             } else {
               setNewPatternUrl(data.imageUrl);
             }
           }
         } catch (error) {
           console.error("Error uploading pattern:", error);
         } finally {
           setIsUploading(false);
         }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setIsUploading(true);
      const uploadPromises = Array.from(files).map((file: File) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = async () => {
             const base64String = reader.result as string;
             try {
               const res = await fetch(apiUrl('/api/upload'), {
                 method: 'POST',
                 headers: { 'Content-Type': 'application/json' },
                 body: JSON.stringify({ base64: base64String, fileName: file.name })
               });
               const data = await res.json();
               if (data.imageUrl) {
                 resolve(data.imageUrl);
               } else {
                 resolve('');
               }
             } catch (err) {
               console.error("Upload failed", err);
               resolve('');
             }
          };
          reader.readAsDataURL(file);
        });
      });
      const results = await Promise.all(uploadPromises);
      const successfulUploads = results.filter(r => r !== '');
      if (isEdit && editingProduct) {
        setEditingProduct({
          ...editingProduct, 
          galleryImages: [...(editingProduct.galleryImages || []), ...successfulUploads]
        });
      } else {
        setNewGalleryImages(prev => [...prev, ...successfulUploads]);
      }
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setIsUploading(true);
      const validColors = newColors.split(',').map(c => c.trim()).filter(Boolean);
      const activeColor = validColors.includes(tempImageColor) ? tempImageColor : (validColors[0] || 'Default');
      
      const uploadPromises = Array.from(files).map((file: File) => {
        return new Promise<{url: string, color: string}>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = async () => {
            const base64String = reader.result as string;
            try {
              const res = await fetch(apiUrl('/api/upload'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ base64: base64String, fileName: file.name })
              });
              const data = await res.json();
              if (data.imageUrl) {
                resolve({ url: data.imageUrl, color: activeColor });
              } else {
                resolve({ url: '', color: activeColor });
              }
            } catch (err) {
              console.error("Upload failed", err);
              resolve({ url: '', color: activeColor });
            }
          };
          reader.readAsDataURL(file);
        });
      });
      
      const results = await Promise.all(uploadPromises);
      const successfulUploads = results.filter(r => r.url !== '');
      setNewImages(prev => [...prev, ...successfulUploads]);
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleEditFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && editingProduct) {
      setIsUploading(true);
      const validColors = editingProduct.colors && editingProduct.colors.length > 0 ? editingProduct.colors : ['Default'];
      const activeColor = validColors.includes(editTempImageColor) ? editTempImageColor : validColors[0];
      
      const uploadPromises = Array.from(files).map((file: File) => {
        return new Promise<{url: string, color: string}>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = async () => {
            const base64String = reader.result as string;
            try {
              const res = await fetch(apiUrl('/api/upload'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ base64: base64String, fileName: file.name })
              });
              const data = await res.json();
              if (data.imageUrl) {
                resolve({ url: data.imageUrl, color: activeColor });
              } else {
                resolve({ url: '', color: activeColor });
              }
            } catch (err) {
              console.error("Upload failed", err);
              resolve({ url: '', color: activeColor });
            }
          };
          reader.readAsDataURL(file);
        });
      });
      
      const results = await Promise.all(uploadPromises);
      const successfulUploads = results.filter(r => r.url !== '');
      setEditNewImages(prev => [...prev, ...successfulUploads]);
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // Add parsed image URL helper
  const addImageToForm = () => {
    if (tempImageUrl.trim()) {
      const validColors = newColors.split(',').map(c => c.trim()).filter(Boolean);
      const activeColor = validColors.includes(tempImageColor) ? tempImageColor : (validColors[0] || 'Default');
      setNewImages(prev => [...prev, { url: tempImageUrl.trim(), color: activeColor }]);
      setTempImageUrl('');
    }
  };

  const removeImageFromServer = async (url: string) => {
    if (url.startsWith('/uploads/') || url.includes('/uploads/') || url.includes('amazonaws.com')) {
      try {
        await fetch(apiUrl('/api/upload'), {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileUrl: url })
        });
      } catch (err) {
        console.error("Failed to delete image", err);
      }
    }
  };

  const removeImageFromForm = async (idx: number) => {
    const imgToRemove = newImages[idx];
    if (imgToRemove && imgToRemove.url) {
      await removeImageFromServer(imgToRemove.url);
    }
    
    if (newIsCustomizable) {
      setNewImages(newImages.map((img, i) => i === idx ? { ...img, url: '' } : img));
    } else {
      setNewImages(newImages.filter((_, i) => i !== idx));
    }
  };

  const removeEditImageFromForm = async (idx: number) => {
    const imgToRemove = editNewImages[idx];
    if (imgToRemove && editingProduct) {
      const isOriginalImage =(editingProduct.images && editingProduct.images.includes(imgToRemove.url)) || 
                              Object.values(editingProduct.colorImages || {}).flat().includes(imgToRemove.url);
      if (!isOriginalImage) {
         await removeImageFromServer(imgToRemove.url);
      } else {
         setImagesToDeleteUponSave(prev => [...prev, imgToRemove.url]);
      }
    }
    
    if (editingProduct?.isCustomizable) {
      setEditNewImages(editNewImages.map((img, i) => i === idx ? { ...img, url: '' } : img));
    } else {
      setEditNewImages(editNewImages.filter((_, i) => i !== idx));
    }
  };

  const handleSendMarketingEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setMarketingStatus('');
    setMarketingError('');
    if (!marketingSubject || !marketingMessage) {
      setMarketingError('Subject and Message are required');
      return;
    }
    
    setIsSendingEmail(true);
    try {
      // In a real scenario, you might want to fetch a list of customers who opted in.
      // For this prototype, we'll extract unique emails from orders.
      const uniqueEmails = Array.from(new Set(orders.map(o => o.customerEmail).filter(Boolean)));
      
      if (uniqueEmails.length === 0) {
        setMarketingError('No customer emails found in orders');
        setIsSendingEmail(false);
        return;
      }
      
      const res = await fetch(apiUrl('/api/emails/promotional'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: marketingSubject,
          message: marketingMessage,
          recipientEmails: uniqueEmails
        })
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to send emails');
      }
      
      const data = await res.json();
      setMarketingStatus(`Successfully sent promotional email to ${data.sentCount} customers.`);
      setMarketingSubject('');
      setMarketingMessage('');
    } catch (err: any) {
      setMarketingError(err.message);
    } finally {
      setIsSendingEmail(false);
    }
  };


  const handleDeleteCoupon = async (code: string) => {
    if (!window.confirm(`Are you sure you want to delete coupon ${code}?`)) return;
    try {
      const res = await fetch(apiUrl(`/api/coupons/${code}`), {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchAdminData();
      } else {
        alert('Failed to delete coupon');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting coupon');
    }
  };

  // Handler to create coupon code

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponSuccess('');
    setCouponError('');

    if (!newCouponCode || !newCouponVal) {
      setCouponError('Please enter coupon code and discount value');
      return;
    }

    try {
      const payload = {
        code: newCouponCode,
        discountType: newCouponType,
        value: Number(newCouponVal),
        isActive: true
      };

      const res = await fetch(apiUrl('/api/coupons'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setCouponSuccess(`Coupon code "${newCouponCode.toUpperCase()}" added successfully!`);
        setNewCouponCode('');
        setNewCouponVal('');
        fetchAdminData();
      } else {
        const errData = await res.json();
        setCouponError(errData.error || 'Server rejected coupon submission');
      }
    } catch (err: any) {
      setCouponError(err.message || 'Error executing coupon registration.');
    }
  };

  // Filter orders based on search strings and status
  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customerEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.transactionId.toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesStatus = statusFilter === 'All' ? true : o.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <section className="bg-[#18181c] border border-white/10 rounded-lg p-4 md:p-8 relative overflow-hidden my-6 md:my-12" id="admin-dashboard">
      <div className="absolute top-0 right-0 w-80 h-80 bg-white/[0.01] rounded-full blur-3xl pointer-events-none" />
      
      <div id="operations-module-top" className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/5 pb-6 mb-8 gap-4">
        <div>
          <span className="font-mono text-xs text-green-400 uppercase tracking-widest block mb-1">
            ● WORKSHOP ADMINISTRATOR CONSOLE
          </span>
          <h2 className="text-2xl md:text-3xl font-display-lg text-white uppercase tracking-tight">
            Nixon operations module
          </h2>
          <p className="text-xs text-[#8e9192] font-sans mt-1">
            Durable File DB Store connected. Direct monitoring of custom graphics, UPI transactions, S3 image paths, and order status dispatches.
          </p>
        </div>

          {/* Console Nav Tabs */}
          <div className="flex flex-wrap md:flex-nowrap bg-[#0d0d10] border border-white/10 p-1 rounded w-full md:w-auto gap-1 shrink-0">
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex-1 md:flex-none text-center text-[10px] md:text-xs font-label-caps py-2 md:py-1.5 px-2 md:px-4 rounded transition-all uppercase tracking-wider whitespace-nowrap ${
                activeTab === 'orders' ? 'bg-white text-[#18181c] font-bold' : 'text-[#8e9192] hover:text-white'
              }`}
            >
              Orders ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`flex-1 md:flex-none text-center text-[10px] md:text-xs font-label-caps py-2 md:py-1.5 px-2 md:px-4 rounded transition-all uppercase tracking-wider whitespace-nowrap ${
                activeTab === 'products' ? 'bg-white text-[#18181c] font-bold' : 'text-[#8e9192] hover:text-white'
              }`}
            >
              Products
            </button>
            <button
              onClick={() => setActiveTab('coupons')}
            className={`flex-1 md:flex-none text-center text-[10px] md:text-xs font-label-caps py-2 md:py-1.5 px-2 md:px-4 rounded transition-all uppercase tracking-wider whitespace-nowrap ${
              activeTab === 'coupons' ? 'bg-white text-[#18181c] font-bold' : 'text-[#8e9192] hover:text-white'
            }`}
          >
            Coupons
          </button>
          <button
            onClick={() => setActiveTab('schema')}
            className={`flex-1 md:flex-none text-center text-[10px] md:text-xs font-label-caps py-2 md:py-1.5 px-2 md:px-4 rounded transition-all uppercase tracking-wider whitespace-nowrap ${
              activeTab === 'schema' ? 'bg-white text-[#18181c] font-bold' : 'text-[#8e9192] hover:text-white'
            }`}
          >
            DB / Code
          </button>
          <button
            onClick={() => setActiveTab('marketing')}
            className={`flex-1 md:flex-none text-center text-[10px] md:text-xs font-label-caps py-2 md:py-1.5 px-2 md:px-4 rounded transition-all uppercase tracking-wider whitespace-nowrap ${
              activeTab === 'marketing' ? 'bg-white text-[#18181c] font-bold' : 'text-[#8e9192] hover:text-white'
            }`}
          >
            Marketing
          </button>
        </div>
      </div>

      {/* STATS OVERVIEW DECK */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-8">
        <div className="bg-[#0e0e11] border border-white/5 p-4 rounded relative">
          <span className="text-[#8e9192] text-[10px] uppercase font-mono block">Aggregate revenue</span>
          <span className="text-2xl font-bold font-mono text-white mt-1 block">
             ${orders.filter(o => o.paymentVerified).reduce((sum, o) => sum + o.total, 0)}
          </span>
          <span className="text-[9px] text-[#8e9192] block mt-1">Verified UPI settlements</span>
        </div>
        <div className="bg-[#0e0e11] border border-white/5 p-4 rounded relative">
          <span className="text-[#8e9192] text-[10px] uppercase font-mono block">Order Queue count</span>
          <span className="text-2xl font-bold font-mono text-white mt-1 block">{orders.length}</span>
          <span className="text-[9px] text-green-500 block mt-1">Active workshop load</span>
        </div>
        <div className="bg-[#0e0e11] border border-white/5 p-4 rounded relative">
          <span className="text-[#8e9192] text-[10px] uppercase font-mono block">Custom Graphics uploads</span>
          <span className="text-2xl font-bold font-mono text-green-400 mt-1 block">
            {orders.reduce((sum, o) => sum + o.items.filter(i => i.customDesign).length, 0)}
          </span>
          <span className="text-[9px] text-[#8e9192] block mt-1">Linked to AWS S3 storage paths</span>
        </div>
        <div className="bg-[#0e0e11] border border-white/5 p-4 rounded relative">
          <span className="text-[#8e9192] text-[10px] uppercase font-mono block">Active Coupons</span>
          <span className="text-2xl font-bold font-mono text-white mt-1 block">
            {coupons.filter(c => c.isActive).length}
          </span>
          <span className="text-[9px] text-[#8e9192] block mt-1">Discount codes active in code</span>
        </div>
      </div>


      {/* TAB CONTENT: ORDERS MASTER VIEW */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-[#0d0d10] border border-white/5 p-3 rounded flex-wrap gap-3">
            <div className="relative w-full max-w-sm flex-1 min-w-[250px]">
              <input
                type="text"
                placeholder="Search orders, clients, or transaction UPI references..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-[#1c1b20] text-xs text-white border border-white/10 rounded px-3 py-2 pl-9 focus:outline-none focus:border-white transition-colors"
              />
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#8e9192]" />
            </div>
            
            <div className="flex items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-[#1c1b20] text-xs text-white border border-white/10 rounded px-3 py-2 focus:outline-none focus:border-white transition-colors"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Printing">Printing</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <div className="text-right text-[10px] text-[#8e9192] font-mono hidden md:block">
                REAL-TIME BANK VERIFICATION INTERFACE
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-[#0e0e11] border border-dashed border-white/5 rounded p-12 text-center text-sm text-[#8e9192] font-medium">
              No orders found matching search criteria.
            </div>
          ) : (
            <div className="space-y-6">
              {paginatedOrders.map((order) => (
                <div key={order.id} className="bg-[#0d0d10] border border-white/10 rounded-lg p-5 space-y-4">
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center border-b border-white/5 pb-4 gap-4 w-full min-w-0">
                    <div className="w-full min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold font-mono text-white text-sm break-all">{order.id}</span>
                        <span className="text-[10px] bg-[#222] border border-white/10 text-white px-2 py-0.5 rounded font-mono shrink-0">
                          {order.date}
                        </span>
                      </div>
                      <p className="text-xs text-[#8e9192] mt-1 font-sans break-words">
                        Client: <strong className="text-white">{order.customerName}</strong> <span className="break-all">({order.customerEmail})</span>
                      </p>
                      {order.phoneNumber && (
                        <p className="text-[10px] text-[#8e9192] mt-0.5 font-mono">
                          Phone: <strong className="text-white">{order.phoneNumber}</strong>
                        </p>
                      )}
                      {order.shippingAddress && (
                        <p className="text-[10px] text-[#8e9192] mt-0.5 font-mono">
                          Shipping Address: <strong className="text-white">{order.shippingAddress}</strong>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                      {/* Payment Verification Badge */}
                      <button
                        onClick={() => handleUpdateOrderStatus(order.id, order.status, !order.paymentVerified)}
                        className={`text-[10px] font-mono font-bold tracking-wider px-3 py-1.5 border rounded uppercase transition-all ${
                          order.paymentVerified 
                            ? 'bg-green-500/10 border-green-500 text-green-500' 
                            : 'bg-yellow-500/10 border-yellow-500 text-yellow-500 hover:bg-green-500/10 hover:border-green-500 hover:text-green-500'
                        }`}
                      >
                        {order.paymentVerified ? '✓ PAYMENT CAPTURED' : '⚠ PENDING VERIFICATION'}
                      </button>

                      {/* Shipping / Printing Stage Switcher */}
                      <div className="flex bg-[#1c1b20] border border-white/10 rounded p-0.5 text-xs text-[#8e9192] overflow-x-auto max-w-full">
                        {(() => {
                          const hasCustom = order.items.some(item => item.customDesign);
                          const statuses = hasCustom ? ['Pending', 'Approved', 'Printing', 'Shipped', 'Cancelled'] : ['Pending', 'Approved', 'Processing', 'Shipped', 'Cancelled'];
                          return statuses.map((st) => (
                            <button
                              key={st}
                              onClick={() => handleUpdateOrderStatus(order.id, st as any, order.paymentVerified)}
                              className={`py-1 px-3 text-[10px] uppercase font-bold tracking-tight transition-all rounded ${
                                order.status === st 
                                  ? 'bg-white text-[#131414] font-extrabold' 
                                  : 'hover:text-white'
                              }`}
                            >
                              {st}
                            </button>
                          ));
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Order Specifications Sheet */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    {/* Column 1: Items breakdown */}
                    <div className="md:col-span-2 space-y-3">
                      <span className="text-[10px] font-mono text-[#8e9192] block uppercase tracking-wider">Garments Order Specification:</span>
                      
                      <div className="space-y-3.5">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex gap-4 items-start bg-[#141418] border border-white/5 p-3 rounded">
                            <Link to={`/product/${item.product.id}`} className="shrink-0 group">
                              <PremiumImage 
                                src={item.customDesign?.previewImage || item.product.colorImages?.[item.selectedColor]?.[0] || item.product.galleryImages?.[0] || item.product.images?.[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'} 
                                alt="Item preview" 
                                className="w-12 h-12 object-cover border border-white/10 group-hover:opacity-80 transition-opacity"
                              />
                            </Link>
                            <div className="text-xs space-y-1 flex-1 min-w-0">
                              <Link to={`/product/${item.product.id}`} className="font-bold text-white hover:underline block truncate">{item.product.name}</Link>
                              <p className="text-[#8e9192] break-words">
                                Selected Color: <strong className="text-white">{item.selectedColor}</strong> | Pref Size: <strong className="text-white">{item.selectedSize}</strong> | Purchase count: <strong className="text-white">{item.quantity}</strong>
                              </p>
                              
                              {/* Custom designs values indicator */}
                              {item.customDesign && (
                                <div className="mt-2 p-2 bg-black border border-dashed border-white/10 text-[9px] text-[#8e9192] space-y-2 rounded font-mono">
                                  <p className="text-white font-bold uppercase text-[8px] flex items-center gap-1">
                                    <Sparkles className="w-3 h-3 text-yellow-400" />
                                    <span>CUSTOM ARTWORK PATH SPEC:</span>
                                  </p>
                                  <p className="truncate text-green-400 mb-2 max-w-full" title={item.customDesign.previewImage || item.customDesign.graphicUrl}>
                                    AWS S3 Storage URL: <a href={item.customDesign.previewImage || item.customDesign.graphicUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{item.customDesign.previewImage || item.customDesign.graphicUrl}</a>
                                  </p>

                                  <div className="flex flex-wrap gap-4 mb-2">
                                    {item.customDesign.previewImage && (
                                      <div className="flex flex-col items-center gap-1">
                                        <div className="relative group">
                                          <a href={item.customDesign.previewImage} target="_blank" rel="noopener noreferrer">
                                            <PremiumImage src={item.customDesign.previewImage} alt="3D Preview" className="w-24 h-24 object-cover border border-[#444748] rounded bg-[#0e0e11] hover:opacity-80 transition-opacity" />
                                          </a>
                                          <div className="absolute top-1 left-1 bg-black/80 px-1 rounded border border-white/10 pointer-events-none">
                                            <span className="text-[7px] font-bold text-white uppercase tracking-wider">3D VIEW</span>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                    {(item.customDesign.layout2DPreview || item.customDesign.dataUrl) && (
                                      <div className="flex flex-col items-center gap-1">
                                        <div className="relative group">
                                          <a href={item.customDesign.layout2DPreview || item.customDesign.dataUrl} target="_blank" rel="noopener noreferrer">
                                            <PremiumImage src={item.customDesign.layout2DPreview || item.customDesign.dataUrl} alt="2D Layout" className="w-24 h-24 object-contain border border-[#444748] rounded bg-[#18181c] hover:opacity-80 transition-opacity" />
                                          </a>
                                          <div className="absolute top-1 left-1 bg-black/80 px-1 rounded border border-white/10 pointer-events-none">
                                            <span className="text-[7px] font-bold text-white uppercase tracking-wider">2D LAYOUT</span>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {item.customDesign.layouts && Object.keys(item.customDesign.layouts).some(k => (item.customDesign!.layouts as any)[k].length > 0) && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 bg-[#0a0a0c] p-2 rounded border border-[#2a2a2a]">
                                      {Object.entries(item.customDesign.layouts).map(([side, stickers]) => {
                                         if (!stickers || (stickers as any).length === 0) return null;
                                         return (
                                           <div key={side} className="text-left">
                                              <span className="block text-[8px] uppercase tracking-wider text-white mb-1 border-b border-[#2a2a2a] pb-1">{side} Placements</span>
                                              <ul className="space-y-1.5 mt-2">
                                                {(stickers as any).map((sticker: any, sIdx: number) => (
                                                  <li key={sIdx} className="text-[9px] font-mono whitespace-normal break-words text-[#8e9192] flex flex-col gap-1 items-start bg-[#141414] p-1.5 rounded border border-[#2a2a2a]">
                                                    <div className="flex justify-between w-full items-start gap-1">
                                                      <span className="text-white font-bold text-[8px] leading-tight flex items-center gap-1">
                                                        <div>
                                                          Layer {sIdx + 1}
                                                          {sticker.name && <span className="block text-[#a8b1ff] font-normal mt-0.5">{sticker.name}</span>}
                                                        </div>
                                                        {sticker.color && (
                                                          <span className="inline-block w-3 h-3 rounded-full border border-[#444748] shadow-sm ml-1" style={{ backgroundColor: sticker.color }} title={`Color: ${sticker.color}`} />
                                                        )}
                                                      </span>
                                                      <div className="flex flex-col gap-1 items-end shrink-0">
                                                        {sticker.svgUrl && (
                                                          <button onClick={(e) => { e.preventDefault(); forceDownload(sticker.svgUrl, `${sticker.name || 'custom-image'}-colored-${sIdx+1}.svg`); }} className="text-[#10b981] hover:text-white hover:bg-[#2a2a2a] transition-colors inline-block bg-[#1c1b1b] px-1.5 py-0.5 rounded border border-[#444748] text-[7px] whitespace-nowrap">Download SVG</button>
                                                        )}
                                                        {sticker.coloredUrl ? (
                                                          <button onClick={(e) => { e.preventDefault(); forceDownload(sticker.coloredUrl, `${sticker.name || 'custom-image'}-colored-${sIdx+1}.png`); }} className="text-[#8b5cf6] hover:text-white hover:bg-[#2a2a2a] transition-colors inline-block bg-[#1c1b1b] px-1.5 py-0.5 rounded border border-[#444748] text-[7px] whitespace-nowrap">Download PNG</button>
                                                        ) : (sticker.isCustom || (!sticker.name && sticker.url && sticker.url.startsWith('data:'))) && sticker.url ? (
                                                          <button onClick={(e) => { e.preventDefault(); forceDownload(sticker.url, sticker.name || `custom-image-layer-${sIdx+1}`); }} className="text-[#8b5cf6] hover:text-white hover:bg-[#2a2a2a] transition-colors inline-block bg-[#1c1b1b] px-1.5 py-0.5 rounded border border-[#444748] text-[7px] whitespace-nowrap">Download Image</button>
                                                        ) : null}
                                                      </div>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-x-2 w-full text-[8px]">
                                                      <span>X: {Math.round(sticker.x || 0)}</span>
                                                      <span>Y: {Math.round(sticker.y || 0)}</span>
                                                      <span>W: {Math.round(sticker.width || 0)}</span>
                                                      <span>H: {Math.round(sticker.height || 0)}</span>
                                                    </div>
                                                    {sticker.rotation ? <span>R: {Math.round(sticker.rotation || 0)}°</span> : null}
                                                  </li>
                                                ))}
                                              </ul>
                                           </div>
                                         );
                                      })}
                                    </div>
                                  )}

                                  {/* Legacy format fallback for previewImages */}
                                  {item.customDesign.previewImages && Object.keys(item.customDesign.previewImages).length > 0 && (!item.customDesign.layouts || Object.keys(item.customDesign.layouts).length === 0) && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-3 bg-[#0a0a0c] p-2 rounded border border-[#2a2a2a] mt-2">
                                      {(['front', 'back', 'left', 'right'] as const).map(side => {
                                         const fullImg = item.customDesign?.previewImages?.[side];
                                         const stickerImg = item.customDesign?.stickerOnlyImages?.[side];
                                         if (!fullImg && !stickerImg) return null;
                                         return (
                                           <div key={side} className="text-center">
                                             <span className="block text-[8px] uppercase tracking-wider text-[#8e9192] mb-1 border-b border-[#2a2a2a] pb-1">{side} Side Layers</span>
                                              <div className="flex gap-2 justify-center h-20 mt-2">
                                                {fullImg && (
                                                   <div className="flex flex-col items-center gap-1">
                                                     <a href={resolveMediaUrl(fullImg)} target="_blank" rel="noopener noreferrer" className="h-16 block">
                                                       <PremiumImage src={fullImg} className="h-full w-auto object-cover rounded hover:opacity-80 transition-opacity bg-white border border-white/10" title="Full Composite" />
                                                     </a>
                                                     <span className="text-[9px] text-[#8e9192]">Preview</span>
                                                   </div>
                                                )}
                                                {stickerImg && (
                                                   <div className="flex flex-col items-center gap-1">
                                                     <button onClick={(e) => { e.preventDefault(); forceDownload(stickerImg, `design-${side}.png`); }} className="h-16 block cursor-pointer">
                                                       <PremiumImage src={stickerImg} className="h-full w-auto object-contain rounded hover:opacity-80 transition-opacity border border-[#444748] bg-black/50" title="Stickers Only (Print File Snapshot)" />
                                                     </button>
                                                     <span className="text-[9px] text-green-400 font-bold">Print Snapshot</span>
                                                   </div>
                                                )}
                                              </div>
                                           </div>
                                         );
                                      })}
                                    </div>
                                  )}

                                  <p className="break-words whitespace-normal">
                                    Technical printing choice: <strong className="text-white">{item.customDesign.printStyle || "Standard print"}</strong>
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Column 2: UPI details checklist */}
                    <div className="bg-[#141418] border border-white/5 p-4 rounded space-y-3 text-xs">
                      <span className="text-[10px] font-mono text-[#8e9192] block uppercase tracking-wider">UPI SETTLEMENT LOG:</span>
                      
                      <div className="space-y-1.5 font-mono text-[10px]">
                        <p className="flex justify-between items-start gap-4">
                          <span className="text-[#8e9192] whitespace-nowrap">TRANSACTION ID:</span>
                          <strong className="text-white tracking-widest text-right break-all">{order.transactionId}</strong>
                        </p>
                        {order.upiReceipt && (
                          <div className="flex justify-between items-center py-1">
                            <span className="text-[#8e9192]">RECEIPT:</span>
                            <a href={order.upiReceipt} target="_blank" rel="noopener noreferrer" className="block w-8 h-8 rounded border border-white/10 overflow-hidden hover:opacity-80 transition-opacity">
                              <PremiumImage src={order.upiReceipt} className="w-full h-full object-cover" alt="UPI Receipt" />
                            </a>
                          </div>
                        )}
                        <p className="flex justify-between">
                          <span className="text-[#8e9192]">GATEWAY ROUTER:</span>
                          <span className="text-white">BHIM_UPI_GATEWAY</span>
                        </p>
                        <p className="flex justify-between border-t border-white/5 pt-1.5 mt-1.5">
                          <span className="text-[#8e9192]">Total price:</span>
                          <span className="text-white font-bold">₹{order.items.reduce((sum, item) => sum + ((item.customDesign?.totalPrice ?? item.product.price) * item.quantity), 0)}</span>
                        </p>
                      </div>

                      {/* Dispatch tracking number attachment */}
                      <div className="border-t border-white/5 pt-3 space-y-1.5">
                        <label className="text-[9px] text-[#8e9192] font-mono uppercase block">Dispatch Carrier Tracking Code:</label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            placeholder={order.trackingNumber || "Enter tracking ID..."}
                            value={trackingNumberInput[order.id] || ''}
                            onChange={(e) => setTrackingNumberInput({
                              ...trackingNumberInput,
                              [order.id]: e.target.value
                            })}
                            className="bg-black text-[10px] text-white border border-white/10 rounded px-2 py-1 flex-1 focus:outline-none focus:border-white w-full sm:w-auto min-w-0"
                          />
                          <button
                            onClick={() => handleUpdateOrderStatus(order.id, order.status, order.paymentVerified)}
                            className="bg-white text-black py-1 px-2 text-[10px] font-bold rounded hover:bg-gray-200 w-full sm:w-auto shrink-0"
                          >
                            Update
                          </button>
                        </div>
                      </div>

                      {order.notes && (
                        <div className="border-t border-white/5 pt-3">
                          <span className="text-[9px] text-[#8e9192] font-mono block">CLIENT SPEC NOTE:</span>
                          <p className="text-[10px] text-[#e5e2e1] italic mt-1 bg-black p-2 border border-white/5 rounded">
                            "{order.notes}"
                          </p>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-between items-center bg-[#0d0d10] border border-white/5 p-3 rounded mt-6">
              <button
                onClick={() => {
                  setCurrentPage(p => Math.max(1, p - 1));
                  setTimeout(() => {
                    document.getElementById('operations-module-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 100);
                }}
                disabled={currentPage === 1}
                className="text-xs px-3 py-1.5 bg-[#1c1b20] text-white border border-white/10 rounded disabled:opacity-50 hover:bg-white/5 transition-colors"
              >
                Previous
              </button>
              <span className="text-[10px] text-[#8e9192] font-mono">
                PAGE {currentPage} OF {totalPages}
              </span>
              <button
                onClick={() => {
                  setCurrentPage(p => Math.min(totalPages, p + 1));
                  setTimeout(() => {
                    document.getElementById('operations-module-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 100);
                }}
                disabled={currentPage === totalPages}
                className="text-xs px-3 py-1.5 bg-[#1c1b20] text-white border border-white/10 rounded disabled:opacity-50 hover:bg-white/5 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: PRODUCTS CONFIGURATOR FOR NEW RELEASES */}
      {activeTab === 'products' && (
        <div className="space-y-8">
          <form onSubmit={handleCreateProduct} className="bg-[#0e0e11] border border-white/10 p-6 rounded-lg space-y-5">
            <div className="border-b border-white/5 pb-4">
              <h3 className="text-lg font-bold text-white uppercase tracking-tight">Add New Collection Piece</h3>
              <p className="text-[11px] text-[#8e9192] mt-0.5">Define design criteria, and store multiple photographs for fluid viewing catalog slides.</p>
            </div>

            {productCreationSuccess && (
              <div className="bg-green-500/10 border border-green-500 text-green-500 p-3 text-xs rounded">
                ✓ Product successfully added to our database catalog storage, active instantly!
              </div>
            )}

            {productCreationError && (
              <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 text-xs rounded">
                ⚠ {productCreationError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#8e9192] font-semibold uppercase">Product Title / Spec Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Heavy French Terry Boxy Tee"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-[#18181c] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Category</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none"
                    >
                      <option value="Hoodies">Hoodies</option>
                      <option value="T-Shirts">T-Shirts</option>
                      <option value="Caps">Caps</option>
                      <option value="Outerwear">Outerwear</option>
                      <option value="Bottoms">Bottoms</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Base Unit Price (₹)</label>
                    <input
                      type="number"
                      required
                      placeholder="75"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none"
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Total Qty</label>
                    <input
                      type="number"
                      placeholder="50"
                      value={newColors.split(',').map(c => c.trim()).filter(Boolean).length > 0 ? newColors.split(',').map(c => c.trim()).filter(Boolean).reduce((acc, color) => acc + (newColorQuantities[color] === undefined || newColorQuantities[color] === '' ? 50 : Number(newColorQuantities[color])), 0) : newQuantity}
                      onChange={(e) => setNewQuantity(e.target.value)}
                      disabled={newColors.split(',').map(c => c.trim()).filter(Boolean).length > 0}
                      className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#8e9192] font-semibold uppercase">Product Description & Specs</label>
                  <textarea
                    placeholder="Insert premium description detail, weighting, custom-fit, block alignments..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    rows={4}
                    className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-[#8e9192] font-semibold uppercase">Additional Details (Bullet points)</label>
                  <textarea
                    placeholder="- 100% Cotton\n- Made in Canada"
                    value={newAdditionalInfo}
                    onChange={(e) => setNewAdditionalInfo(e.target.value)}
                    rows={3}
                    className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none whitespace-pre"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs text-[#8e9192] font-semibold uppercase">3D Base Pattern Texture (Optional)</label>
                  <div className="flex gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePatternFileUpload(e, false)}
                      disabled={isUploading}
                      className="text-xs text-[#8e9192] file:mr-2 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#2a2a2a] file:text-white hover:file:bg-[#333] transition-colors disabled:opacity-50"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Or paste https://example.com/pattern.jpg"
                    value={newPatternUrl}
                    onChange={(e) => setNewPatternUrl(e.target.value)}
                    className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none mt-2"
                  />
                  {newPatternUrl && (
                    <div className="mt-2 relative w-16 h-16 border border-white/10 rounded overflow-hidden">
                      <PremiumImage src={newPatternUrl} alt="Pattern Preview" className="w-full h-full object-cover" />
                      <button onClick={() => setNewPatternUrl('')} className="absolute top-0 right-0 bg-black/50 p-1 text-white hover:text-red-500">
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Sizes, Colors & Image collection tracks */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#8e9192] font-semibold uppercase">Colors (comma separated)</label>
                  <input
                    type="text"
                    value={newColors}
                    onChange={(e) => setNewColors(e.target.value)}
                    className="w-full bg-[#18181c] text-[#e5e2e1] border border-white/10 rounded p-2 text-xs"
                  />
                </div>
                {newColors.split(',').map(c => c.trim()).filter(Boolean).length > 0 && (
                  <div className="space-y-2 p-3 bg-[#0e0e11] border border-white/5 rounded">
                    <label className="text-[10px] text-[#8e9192] font-semibold uppercase block border-b border-white/5 pb-1 mb-2">Color Quantities</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {newColors.split(',').map(c => c.trim()).filter(Boolean).map(color => (
                        <div key={color} className="flex flex-col gap-1">
                          <span className="text-[10px] text-white truncate">{color} qty</span>
                          <input 
                            type="number" 
                            placeholder="50"
                            value={newColorQuantities[color] || ''} 
                            onChange={(e) => setNewColorQuantities(prev => ({...prev, [color]: e.target.value}))}
                            className="flex-1 min-w-0 bg-[#18181c] text-[#e5e2e1] border border-white/10 rounded px-2 py-1 text-[10px] uppercase font-mono"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {newIsCustomizable && newColors.split(',').map(c => c.trim()).filter(Boolean).length > 0 && (
                  <div className="space-y-2 p-3 bg-[#0e0e11] border border-white/5 rounded">
                    <label className="text-[10px] text-[#8e9192] font-semibold uppercase block border-b border-white/5 pb-1 mb-2">Exact Color Hex Codes (3D Model Colors)</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {newColors.split(',').map(c => c.trim()).filter(Boolean).map(color => (
                        <div key={color} className="flex flex-col gap-1">
                          <span className="text-[10px] text-white truncate">{color}</span>
                          <div className="flex gap-2 items-center">
                            <input 
                              type="color" 
                              value={newColorHexes[color] || '#ffffff'} 
                              onChange={(e) => setNewColorHexes(prev => ({...prev, [color]: e.target.value}))}
                              className="w-6 h-6 rounded cursor-pointer border-0 p-0 bg-transparent shrink-0"
                            />
                            <input 
                              type="text" 
                              placeholder="#ffffff"
                              value={newColorHexes[color] || ''} 
                              onChange={(e) => setNewColorHexes(prev => ({...prev, [color]: e.target.value}))}
                              className="flex-1 min-w-0 bg-[#18181c] text-[#e5e2e1] border border-white/10 rounded px-2 py-1 text-[10px] uppercase font-mono"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs text-[#8e9192] font-semibold uppercase">Sizes (comma separated)</label>
                  <input
                    type="text"
                    value={newSizes}
                    onChange={(e) => setNewSizes(e.target.value)}
                    className="w-full bg-[#18181c] text-[#e5e2e1] border border-white/10 rounded p-2 text-xs"
                  />
                </div>

                <div className="space-y-1.5 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="newIsCustomizable"
                    checked={newIsCustomizable}
                    onChange={(e) => setNewIsCustomizable(e.target.checked)}
                    className="w-4 h-4 bg-[#18181c] border border-white/10 rounded"
                  />
                  <label htmlFor="newIsCustomizable" className="text-xs text-[#8e9192] font-semibold uppercase">Is Customizable (Enables user printing)</label>
                </div>

                {newIsCustomizable && (
                  <div className="space-y-2">
                    <label className="text-xs border-b border-white/10 pb-1 text-[#8e9192] font-semibold uppercase block">
                      Model Gallery Images (Shown on product card & catalog page)
                    </label>
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handleGalleryFileUpload(e, false)}
                          disabled={isUploading}
                          className="text-xs text-[#8e9192] file:mr-2 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#2a2a2a] file:text-white hover:file:bg-[#333] transition-colors disabled:opacity-50"
                        />
                      </div>
                      <div className="flex gap-2">
                         <input
                          type="text"
                          placeholder="Paste image URL and add..."
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = e.currentTarget.value.trim();
                              if (val) {
                                setNewGalleryImages([...newGalleryImages, val]);
                                e.currentTarget.value = '';
                              }
                            }
                          }}
                          className="flex-1 bg-[#18181c] text-[#e5e2e1] border border-white/10 rounded p-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                         {newGalleryImages.map((img, idx) => (
                           <div 
                             key={idx} 
                             draggable
                             onDragStart={() => setDraggedGalleryIdx(idx)}
                             onDragOver={(e) => e.preventDefault()}
                             onDrop={(e) => {
                               e.preventDefault();
                               if (draggedGalleryIdx !== null && draggedGalleryIdx !== idx) {
                                 const newArr = [...newGalleryImages];
                                 const item = newArr.splice(draggedGalleryIdx, 1)[0];
                                 newArr.splice(idx, 0, item);
                                 setNewGalleryImages(newArr);
                               }
                               setDraggedGalleryIdx(null);
                             }}
                             className="relative group w-16 h-20 border border-white/10 rounded overflow-hidden cursor-move"
                           >
                             <PremiumImage src={img} alt="gallery" className="w-full h-full object-cover pointer-events-none" />
                             <button type="button" onClick={() => {
                               removeImageFromServer(img);
                               setNewGalleryImages(newGalleryImages.filter((_, i) => i !== idx));
                             }} className="absolute inset-0 bg-red-600/80 items-center justify-center hidden group-hover:flex text-[9px] uppercase font-bold text-white z-10 transition-opacity">Rm</button>
                           </div>
                         ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* AWS S3 styled Photos Deck adding multiple images */}
                <div className="space-y-2">
                  <label className="text-xs text-[#8e9192] font-semibold uppercase block">
                    Product Image URLs & Files (Multi-Image Showcase)
                    {newIsCustomizable && " (Layer 1: Front, Layer 2: Back, Layer 3: Left, Layer 4: Right)"}
                  </label>
                  
                  <div className="flex gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      multiple={!newIsCustomizable}
                      onChange={handleFileUpload}
                      disabled={isUploading}
                      className="text-xs text-[#8e9192] file:mr-2 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#2a2a2a] file:text-white hover:file:bg-[#333] transition-colors disabled:opacity-50"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Paste premium Unsplash / secure product image URL..."
                      value={tempImageUrl}
                      onChange={(e) => setTempImageUrl(e.target.value)}
                      className="bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs flex-1 focus:outline-none min-w-0"
                    />
                    <select
                      value={tempImageColor}
                      onChange={(e) => setTempImageColor(e.target.value)}
                      className="bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none w-full sm:w-[120px]"
                    >
                      {newColors.split(',').map(c => c.trim()).filter(Boolean).map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={addImageToForm}
                      className="bg-white text-black text-xs font-bold px-3 py-2 uppercase hover:bg-gray-200 transition-all shrink-0 w-full sm:w-auto"
                    >
                      Add Link
                    </button>
                  </div>

                  <div className="space-y-4 mt-4">
                    {newColors.split(',').map(c => c.trim()).filter(Boolean).map(color => {
                       const colorImgs = newImages.map((img, idx) => ({ img, idx })).filter(x => x.img.color === color);
                       // When customizable, we want to always show the color block holding 4 slots. If not, only show if it has images.
                       if (!newIsCustomizable && colorImgs.length === 0) return null;
                       
                       const labels = newIsCustomizable ? ['Front', 'Back', 'Left', 'Right', 'Extra 1', 'Extra 2'] : ['Pic 1', 'Pic 2', 'Pic 3', 'Pic 4', 'Pic 5', 'Pic 6', 'Pic 7', 'Pic 8'];
                       const slotsCount = newIsCustomizable ? Math.max(4, colorImgs.length) : colorImgs.length + 1;
                       
                       return (
                         <div key={color} className="border border-white/5 bg-[#0a0a0c] p-2 rounded">
                           <p className="text-[10px] text-[#8e9192] uppercase font-bold mb-2 border-b border-white/5 pb-1">{color} Images</p>
                           <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                             {Array.from({ length: slotsCount }).map((_, localIdx) => {
                               const item = colorImgs[localIdx];
                               const hasImg = item && item.img.url && item.img.url !== '';
                               
                               if (hasImg) {
                                 return (
                                   <div 
                                     key={`filled-${localIdx}`} 
                                     draggable
                                     onDragStart={() => setDraggedImageItem({ color, localIdx, isEdit: false })}
                                     onDragOver={(e) => {
                                       if (draggedImageItem && draggedImageItem.color === color && !draggedImageItem.isEdit) {
                                         e.preventDefault();
                                       }
                                     }}
                                     onDrop={(e) => {
                                       e.preventDefault();
                                       if (draggedImageItem && draggedImageItem.color === color && !draggedImageItem.isEdit) {
                                         if (draggedImageItem.localIdx !== localIdx) {
                                           const sourceIdx = colorImgs[draggedImageItem.localIdx].idx;
                                           const targetIdx = colorImgs[localIdx].idx;
                                           const newArr = [...newImages];
                                           const item = newArr.splice(sourceIdx, 1)[0];
                                           // After splicing, the targetIdx might have shifted if sourceIdx < targetIdx
                                           const adjustedTargetIdx = sourceIdx < targetIdx ? targetIdx - 1 : targetIdx;
                                           newArr.splice(adjustedTargetIdx, 0, item);
                                           setNewImages(newArr);
                                         }
                                       }
                                       setDraggedImageItem(null);
                                     }}
                                     className="relative group border border-white/10 rounded overflow-hidden aspect-[3/4] bg-[#1c1b20] cursor-move"
                                   >
                                     <PremiumImage src={item.img.url} alt="Spec" className="w-full h-full object-cover pointer-events-none" />
                                     {newIsCustomizable && (
                                       <div className="absolute top-0 left-0 right-0 bg-black/80 px-1 py-1 backdrop-blur-sm transition-opacity opacity-100">
                                         <p className="text-[9px] text-white font-mono font-bold uppercase tracking-wider text-center pointer-events-none">{labels[localIdx] || `E${localIdx - 3}`}</p>
                                       </div>
                                     )}
                                     <button
                                       type="button"
                                       onClick={() => removeImageFromForm(item.idx)}
                                       className="absolute inset-0 bg-red-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all text-[10px] font-bold text-white uppercase text-center"
                                     >
                                       Remove
                                     </button>
                                   </div>
                                 );
                               } else {
                                 // Empty slot with built-in hidden file uploader overlaying the entire box
                                 return (
                                   <div key={`empty-${localIdx}`} className="relative border border-dashed border-white/20 rounded flex items-center justify-center aspect-[3/4] bg-[#141418] hover:bg-[#1a1a20] transition-colors cursor-pointer group">
                                     <span className="text-[9px] text-[#8e9192] group-hover:text-white transition-colors uppercase font-bold text-center pointer-events-none">
                                       Upload{newIsCustomizable ? <><br/>{labels[localIdx]}</> : ""}
                                     </span>
                                     <input 
                                       type="file" 
                                       accept="image/*"
                                       multiple={!newIsCustomizable}
                                       onChange={(e) => {
                                         handleSlotFileUpload(color, localIdx, e.target.files, false);
                                         e.target.value = '';
                                       }}
                                       className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                     />
                                   </div>
                                 );
                               }
                             })}
                           </div>
                         </div>
                       );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 flex justify-end">
              {isUploading ? (
                <div className="flex items-center justify-center py-3">
                  <Loader2 className="w-5 h-5 animate-spin text-white" />
                  <span className="ml-2 text-xs text-[#8e9192]">Uploading image...</span>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isUploading || isSaving || productCreationSuccess}
                  className={`font-label-caps text-xs py-3 px-8 font-bold uppercase transition-all tracking-widest disabled:opacity-50 ${productCreationSuccess ? 'bg-green-500 text-white' : 'bg-white text-black hover:bg-black hover:text-white hover:border hover:border-white'}`}
                >
                  {isSaving ? (
                    <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Saving...</span>
                  ) : productCreationSuccess ? (
                    "Product Added Successfully!"
                  ) : (
                    "Initialize & Add Product to Catalog"
                  )}
                </button>
              )}
            </div>
          </form>

          {/* List existing products */}
          <div className="bg-[#0e0e11] border border-white/10 p-6 rounded-lg space-y-5">
            <div className="border-b border-white/5 pb-4 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white uppercase tracking-tight">Active Catalog Management</h3>
                <p className="text-[11px] text-[#8e9192] mt-0.5">Toggle product availability or view specs.</p>
              </div>
              <div className="flex items-center gap-4">
                {positionsSaveSuccess && <span className="text-green-500 text-xs">Positions Saved!</span>}
                <button
                  onClick={handleSavePositions}
                  disabled={isSavingPositions}
                  className="bg-white text-black px-4 py-2 rounded text-xs font-bold uppercase tracking-wider hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  {isSavingPositions ? 'Saving...' : 'Save Ordering'}
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              {allProducts.map((product, idx) => {
                let previewImg = '';
                if (product.galleryImages && product.galleryImages.length > 0) {
                  previewImg = product.galleryImages[0];
                } else if (product.colorImages) {
                  const firstColor = product.colors && product.colors.length > 0 ? product.colors[0] : Object.keys(product.colorImages)[0];
                  if (firstColor && product.colorImages[firstColor] && product.colorImages[firstColor][0]) {
                    previewImg = product.colorImages[firstColor][0];
                  }
                }
                if (!previewImg) {
                  if (product.images && product.images.length > 0) {
                    previewImg = product.images[0];
                  } else if (product.colorImages) {
                    previewImg = Object.values(product.colorImages).flat().filter(Boolean)[0] || '';
                  }
                }

                return (
                <div key={product.id} className="flex flex-col md:flex-row gap-4 items-start md:items-center bg-[#131313] border border-white/5 p-4 rounded group hover:border-[#444748] transition-colors">
                  <div className="flex gap-4 w-full md:w-auto flex-1 min-w-0">
                    <div className="w-16 h-16 shrink-0 bg-[#1c1b20] rounded overflow-hidden border border-white/10">
                      <PremiumImage
                        src={previewImg}
                        alt={product.name}
                        className={`w-full h-full object-cover ${!product.available ? 'grayscale opacity-50' : ''}`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className={`text-sm font-bold uppercase ${!product.available ? 'text-[#8e9192] line-through' : 'text-white'}`}>{product.name}</h4>
                        <span className="text-[9px] uppercase tracking-wider font-mono text-[#8e9192] bg-[#1c1b20] px-1.5 py-0.5 rounded border border-white/5">
                          {product.category}
                        </span>
                        {product.isCustomizable && (
                          <span className="text-[9px] uppercase tracking-wider font-mono text-blue-400 bg-blue-900/20 px-1.5 py-0.5 rounded border border-blue-500/20">
                            Customizable
                          </span>
                        )}
                        <span className="text-[9px] uppercase tracking-wider font-mono text-[#8e9192] bg-[#1c1b20] px-1.5 py-0.5 rounded border border-white/5">
                          Qty: {product.quantity !== undefined ? product.quantity : 50}
                        </span>
                        <div className="flex items-center gap-2 text-[9px] uppercase tracking-wider font-mono text-[#8e9192] bg-[#1c1b20] px-1.5 py-0.5 rounded border border-white/5">
                          <span>Pos:</span>
                          <select 
                            className="bg-transparent text-white w-12 focus:outline-none cursor-pointer"
                            value={productPositions[product.id] ?? product.position ?? idx}
                            onChange={(e) => setProductPositions(prev => ({ ...prev, [product.id]: Number(e.target.value) }))}
                          >
                            {allProducts.map((_, i) => (
                              <option key={i} value={i} className="bg-[#18181c] text-white">{i}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <p className="text-xs text-[#8e9192] mt-1 line-clamp-1">{product.description}</p>
                      <p className="text-[10px] text-white font-mono mt-1">₹{product.price}</p>
                    </div>
                  </div>
                  <div className="w-full md:w-auto">
                    <div className="flex gap-2 w-full">
                      <button
                        onClick={() => startEditingProduct(product)}
                        className="flex-1 md:flex-none text-[10px] font-bold font-mono tracking-widest px-2 md:px-4 py-2 uppercase border rounded transition-all text-blue-400 border-blue-500/30 hover:bg-blue-500/10"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleToggleProductAvailability(product.id, product.available ?? true)}
                        className={`flex-1 md:flex-none text-[10px] font-bold font-mono tracking-widest px-2 md:px-4 py-2 uppercase border rounded transition-all ${
                          product.available ?? true
                            ? 'text-yellow-400 border-yellow-500/30 hover:bg-yellow-500/10'
                            : 'text-green-400 border-green-500/30 hover:bg-green-500/10'
                        }`}
                      >
                        {(product.available ?? true) ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product.id)}
                        className="flex-1 md:flex-none text-[10px] font-bold font-mono tracking-widest px-2 md:px-4 py-2 uppercase border rounded transition-all text-red-400 border-red-500/30 hover:bg-red-500/10"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
              })}
            </div>
          </div>
          
          {editingProduct && (
            <div className="fixed inset-0 z-[100] flex justify-center items-start px-4 pb-12 pt-24 md:pt-[140px] bg-black/90 backdrop-blur-md overflow-y-auto">
              <div className="w-full max-w-md">
                <form onSubmit={handleUpdateProduct} className="bg-[#18181c] border border-white/10 rounded-lg p-6 w-full space-y-4">
                  <h3 className="text-lg font-bold text-white uppercase tracking-tight">Edit Product</h3>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Product Title</label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name}
                      onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                      className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Category</label>
                    <select
                      value={editingProduct.category}
                      onChange={(e) => setEditingProduct({...editingProduct, category: e.target.value})}
                      className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                    >
                      <option value="Hoodies">Hoodies</option>
                      <option value="T-Shirts">T-Shirts</option>
                      <option value="Caps">Caps</option>
                      <option value="Outerwear">Outerwear</option>
                      <option value="Bottoms">Bottoms</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#8e9192] font-semibold uppercase">Base Unit Price (₹)</label>
                      <input
                        type="number"
                        required
                        value={editingProduct.price}
                        onChange={(e) => setEditingProduct({...editingProduct, price: Number(e.target.value)})}
                        className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#8e9192] font-semibold uppercase">Total Quantity</label>
                      <input
                        type="number"
                        value={editingProduct.colors && editingProduct.colors.length > 0 ? editingProduct.colors.reduce((acc, c) => acc + (editingProduct.colorQuantity?.[c] !== undefined ? editingProduct.colorQuantity[c] : 50), 0) : (editingProduct.quantity !== undefined ? editingProduct.quantity : 50)}
                        onChange={(e) => setEditingProduct({...editingProduct, quantity: Number(e.target.value)})}
                        disabled={editingProduct.colors && editingProduct.colors.length > 0}
                        className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white disabled:opacity-50"
                      />
                    </div>
                  </div>
                  
                  {editingProduct.colors && editingProduct.colors.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#8e9192] font-semibold uppercase">Color Quantities</label>
                      <div className="grid grid-cols-2 gap-2">
                        {editingProduct.colors.map(color => (
                          <div key={color} className="flex flex-col gap-1">
                            <span className="text-[10px] text-white">{color} qty</span>
                            <input
                              type="number"
                              placeholder="50"
                              value={editingProduct.colorQuantity?.[color] !== undefined ? editingProduct.colorQuantity[color] : ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditingProduct(prev => {
                                  if (!prev) return prev;
                                  const cq = { ...prev.colorQuantity };
                                  if (val === '') {
                                    delete cq[color];
                                  } else {
                                    cq[color] = Number(val);
                                  }
                                  return { ...prev, colorQuantity: cq };
                                });
                              }}
                              className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-2 py-1 text-xs focus:outline-none focus:border-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Product Description</label>
                    <textarea
                      value={editingProduct.description}
                      onChange={(e) => setEditingProduct({...editingProduct, description: e.target.value})}
                      rows={4}
                      className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Additional Details (Bullet points)</label>
                    <textarea
                      value={editingProduct.additionalInfo || ''}
                      onChange={(e) => setEditingProduct({...editingProduct, additionalInfo: e.target.value})}
                      rows={3}
                      className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white whitespace-pre"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">3D Base Pattern Texture (Optional)</label>
                    <div className="flex gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePatternFileUpload(e, true)}
                        disabled={isUploading}
                        className="text-xs text-[#8e9192] file:mr-2 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#2a2a2a] file:text-white hover:file:bg-[#333] transition-colors disabled:opacity-50"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Or paste https://example.com/pattern.jpg"
                      value={editingProduct.patternUrl || ''}
                      onChange={(e) => setEditingProduct({...editingProduct, patternUrl: e.target.value})}
                      className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white mt-2"
                    />
                    {editingProduct.patternUrl && (
                      <div className="mt-2 relative w-16 h-16 border border-white/10 rounded overflow-hidden">
                        <PremiumImage src={editingProduct.patternUrl} alt="Pattern Preview" className="w-full h-full object-cover" />
                        <button onClick={() => setEditingProduct({...editingProduct, patternUrl: ''})} className="absolute top-0 right-0 bg-black/50 p-1 text-white hover:text-red-500">
                          <X size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="editIsCustomizable"
                      checked={editingProduct.isCustomizable}
                      onChange={(e) => setEditingProduct({...editingProduct, isCustomizable: e.target.checked})}
                      className="w-4 h-4 bg-[#0e0e11] border border-white/10 rounded"
                    />
                    <label htmlFor="editIsCustomizable" className="text-xs text-[#8e9192] font-semibold uppercase">Is Customizable (Enables user printing)</label>
                  </div>

                  {editingProduct.isCustomizable && (
                    <div className="space-y-2 mt-4 p-4 border border-white/5 rounded-lg bg-[#0e0e11] shadow-inner">
                      <label className="text-xs border-b border-white/10 pb-1 text-[#8e9192] font-semibold uppercase block">
                        Model Gallery Images (Shown on product card & catalog page)
                      </label>
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => handleGalleryFileUpload(e, true)}
                            disabled={isUploading}
                            className="text-xs text-[#8e9192] file:mr-2 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#2a2a2a] file:text-white hover:file:bg-[#333] transition-colors disabled:opacity-50"
                          />
                        </div>
                        <div className="flex gap-2">
                           <input
                            type="text"
                            placeholder="Paste image URL and add..."
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const val = e.currentTarget.value.trim();
                                if (val) {
                                  setEditingProduct({...editingProduct, galleryImages: [...(editingProduct.galleryImages || []), val]});
                                  e.currentTarget.value = '';
                                }
                              }
                            }}
                            className="flex-1 bg-black text-[#e5e2e1] border border-white/10 rounded p-2 text-xs focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                           {(editingProduct.galleryImages || []).map((img, idx) => (
                             <div 
                               key={idx} 
                               draggable
                               onDragStart={() => setDraggedGalleryIdx(idx)}
                               onDragOver={(e) => e.preventDefault()}
                               onDrop={(e) => {
                                 e.preventDefault();
                                 if (draggedGalleryIdx !== null && draggedGalleryIdx !== idx && editingProduct.galleryImages) {
                                   const newArr = [...editingProduct.galleryImages];
                                   const item = newArr.splice(draggedGalleryIdx, 1)[0];
                                   newArr.splice(idx, 0, item);
                                   setEditingProduct({...editingProduct, galleryImages: newArr});
                                 }
                                 setDraggedGalleryIdx(null);
                               }}
                               className="relative group w-16 h-20 border border-white/10 rounded overflow-hidden cursor-move"
                             >
                               <PremiumImage src={img} alt="gallery" className="w-full h-full object-cover pointer-events-none" />
                               <button type="button" onClick={() => {
                                 const originalProduct = allProducts.find((p: any) => p.id === editingProduct.id);
                                 const isOriginalImg = originalProduct?.galleryImages?.includes(img);
                                 if (!isOriginalImg) {
                                   removeImageFromServer(img);
                                 } else {
                                   setImagesToDeleteUponSave(prev => [...prev, img]);
                                 }
                                 setEditingProduct({...editingProduct, galleryImages: editingProduct.galleryImages?.filter((_, i) => i !== idx)});
                               }} className="absolute inset-0 bg-red-600/80 items-center justify-center hidden group-hover:flex text-[9px] uppercase font-bold text-white z-10 transition-opacity">Rm</button>
                             </div>
                           ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5 mt-4 p-4 border border-white/5 rounded-lg bg-[#0e0e11] shadow-inner">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase block mb-1">
                      Product Images Setup
                      {editingProduct.isCustomizable && " (Layer 1: Front, Layer 2: Back, Layer 3: Left, Layer 4: Right)"}
                    </label>
                    
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={editTempImageColor}
                        onChange={(e) => setEditTempImageColor(e.target.value)}
                        className="w-full sm:w-1/3 bg-[#18181c] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                      >
                        {(editingProduct.colors && editingProduct.colors.length > 0 ? editingProduct.colors : ['Core Black']).map(color => (
                          <option key={color} value={color}>{color}</option>
                        ))}
                      </select>
                      <div className="flex-1 space-y-2">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            placeholder="Image URL..."
                            value={editTempImageUrl}
                            onChange={(e) => setEditTempImageUrl(e.target.value)}
                            className="flex-1 bg-[#18181c] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white min-w-0"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editTempImageUrl.trim()) {
                                const validColors = editingProduct.colors && editingProduct.colors.length > 0 ? editingProduct.colors : ['Default'];
                                const activeColor = validColors.includes(editTempImageColor) ? editTempImageColor : validColors[0];
                                setEditNewImages(prev => [...prev, { url: editTempImageUrl.trim(), color: activeColor }]);
                                setEditTempImageUrl('');
                              }
                            }}
                            className="btn-light px-4 py-2 text-xs w-full sm:w-auto"
                          >
                            Add Link
                          </button>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          multiple={!editingProduct.isCustomizable}
                          onChange={handleEditFileUpload}
                          disabled={isUploading}
                          className="w-full text-xs text-[#8e9192] file:mr-2 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#2a2a2a] file:text-white hover:file:bg-[#333] transition-colors bg-[#18181c] border border-white/10 rounded disabled:opacity-50"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 mt-4">
                      {(editingProduct.colors && editingProduct.colors.length > 0 ? editingProduct.colors : ['Core Black']).map(color => {
                         const colorImgs = editNewImages.map((img, idx) => ({ img, idx })).filter(x => x.img.color === color);
                         
                         if (!editingProduct.isCustomizable && colorImgs.length === 0) return null;
                         
                         const labels = editingProduct.isCustomizable ? ['Front', 'Back', 'Left', 'Right', 'Extra 1', 'Extra 2'] : ['Pic 1', 'Pic 2', 'Pic 3', 'Pic 4', 'Pic 5', 'Pic 6', 'Pic 7', 'Pic 8'];
                         const slotsCount = editingProduct.isCustomizable ? Math.max(4, colorImgs.length) : colorImgs.length + 1;
                         
                         return (
                           <div key={color} className="border border-white/5 bg-[#0a0a0c] p-2 rounded">
                             <p className="text-[10px] text-[#8e9192] uppercase font-bold mb-2 border-b border-white/5 pb-1">{color} Images</p>
                             <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                               {Array.from({ length: slotsCount }).map((_, localIdx) => {
                                 const item = colorImgs[localIdx];
                                 const hasImg = item && item.img.url && item.img.url !== '';
                                 
                                 if (hasImg) {
                                   return (
                                     <div 
                                       key={`filled-${localIdx}`} 
                                       draggable
                                       onDragStart={() => setDraggedImageItem({ color, localIdx, isEdit: true })}
                                       onDragOver={(e) => {
                                         if (draggedImageItem && draggedImageItem.color === color && draggedImageItem.isEdit) {
                                           e.preventDefault();
                                         }
                                       }}
                                       onDrop={(e) => {
                                         e.preventDefault();
                                         if (draggedImageItem && draggedImageItem.color === color && draggedImageItem.isEdit) {
                                           if (draggedImageItem.localIdx !== localIdx) {
                                             const sourceIdx = colorImgs[draggedImageItem.localIdx].idx;
                                             const targetIdx = colorImgs[localIdx].idx;
                                             const newArr = [...editNewImages];
                                             const item = newArr.splice(sourceIdx, 1)[0];
                                             const adjustedTargetIdx = sourceIdx < targetIdx ? targetIdx - 1 : targetIdx;
                                             newArr.splice(adjustedTargetIdx, 0, item);
                                             setEditNewImages(newArr);
                                           }
                                         }
                                         setDraggedImageItem(null);
                                       }}
                                       className="relative group border border-white/10 rounded overflow-hidden aspect-[3/4] bg-[#1c1b20] cursor-move"
                                     >
                                       <PremiumImage src={item.img.url} alt="Spec" className="w-full h-full object-cover pointer-events-none" />
                                       {editingProduct.isCustomizable && (
                                         <div className="absolute top-0 left-0 right-0 bg-black/80 px-1 py-1 backdrop-blur-sm transition-opacity opacity-100">
                                           <p className="text-[9px] text-white font-mono font-bold uppercase tracking-wider text-center pointer-events-none">{labels[localIdx] || `E${localIdx - 3}`}</p>
                                         </div>
                                       )}
                                       <button
                                         type="button"
                                         onClick={() => removeEditImageFromForm(item.idx)}
                                         className="absolute inset-0 bg-red-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all text-[10px] font-bold text-white uppercase text-center"
                                       >
                                         Remove
                                       </button>
                                     </div>
                                   );
                                 } else {
                                   return (
                                     <div key={`empty-${localIdx}`} className="relative border border-dashed border-white/20 rounded flex items-center justify-center aspect-[3/4] bg-[#141418] hover:bg-[#1a1a20] transition-colors cursor-pointer group">
                                       <span className="text-[9px] text-[#8e9192] group-hover:text-white transition-colors uppercase font-bold text-center pointer-events-none">
                                         Upload{editingProduct.isCustomizable ? <><br/>{labels[localIdx]}</> : ""}
                                       </span>
                                       <input 
                                         type="file" 
                                         accept="image/*"
                                         multiple={!editingProduct.isCustomizable}
                                         onChange={(e) => {
                                           handleSlotFileUpload(color, localIdx, e.target.files, true);
                                           e.target.value = '';
                                         }}
                                         className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                       />
                                     </div>
                                   );
                                 }
                               })}
                             </div>
                           </div>
                         );
                      })}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Colors (comma separated)</label>
                    <input
                      type="text"
                      value={(editingProduct.colors || []).join(', ')}
                      onChange={(e) => setEditingProduct({...editingProduct, colors: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
                      className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                    />
                  </div>
                  {editingProduct.isCustomizable && (editingProduct.colors || []).length > 0 && (
                    <div className="space-y-2 p-3 bg-[#18181c] border border-white/5 rounded">
                      <label className="text-[10px] text-[#8e9192] font-semibold uppercase block border-b border-white/5 pb-1 mb-2">Exact Color Hex Codes (3D Model Colors)</label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {editingProduct.colors.map(color => (
                          <div key={color} className="flex flex-col gap-1">
                            <span className="text-[10px] text-white truncate">{color}</span>
                            <div className="flex gap-2 items-center">
                              <input 
                                type="color" 
                                value={(editingProduct.colorHexes && editingProduct.colorHexes[color]) || '#ffffff'} 
                                onChange={(e) => setEditingProduct({...editingProduct, colorHexes: {...(editingProduct.colorHexes || {}), [color]: e.target.value}})}
                                className="w-6 h-6 rounded cursor-pointer border-0 p-0 bg-transparent shrink-0"
                              />
                              <input 
                                type="text" 
                                placeholder="#ffffff"
                                value={(editingProduct.colorHexes && editingProduct.colorHexes[color]) || ''} 
                                onChange={(e) => setEditingProduct({...editingProduct, colorHexes: {...(editingProduct.colorHexes || {}), [color]: e.target.value}})}
                                className="flex-1 min-w-0 bg-[#0e0e11] text-[#e5e2e1] border border-white/10 rounded px-2 py-1 text-[10px] uppercase font-mono"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#8e9192] font-semibold uppercase">Sizes (comma separated)</label>
                    <input
                      type="text"
                      value={(editingProduct.sizes || []).join(', ')}
                      onChange={(e) => setEditingProduct({...editingProduct, sizes: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
                      className="w-full bg-[#0e0e11] text-white border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:border-white"
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={isUploading || isSaving}
                    className="flex-1 bg-[#222] text-[#8e9192] text-xs font-bold py-2 px-4 rounded border border-white/5 hover:text-white uppercase tracking-wider"
                  >
                    Cancel
                  </button>
                  {isUploading ? (
                    <div className="flex-1 flex items-center justify-center p-2 bg-[#0e0e11] border border-white/5 rounded">
                      <Loader2 className="w-4 h-4 animate-spin text-[#8e9192]" />
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={isUploading || isSaving}
                      className="flex-1 bg-white text-black text-xs font-bold py-2 px-4 rounded hover:bg-gray-200 uppercase tracking-wider disabled:opacity-50"
                    >
                      {isSaving ? (
                        <span className="flex items-center gap-2 justify-center"><Loader2 className="w-4 h-4 animate-spin" /> Saving...</span>
                      ) : (
                        "Save Changes"
                      )}
                    </button>
                  )}
                </div>
              </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: ACTIVE COUPON CREATOR */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#0e0e11] border border-white/10 p-5 rounded-lg space-y-4">
            <div className="border-b border-white/5 pb-3">
              <span className="text-[10px] font-mono text-green-400 uppercase tracking-widest">PROMOTIONAL CODES ENGINE</span>
              <h3 className="text-sm font-bold text-white uppercase mt-1">Create Discount Coupon</h3>
            </div>

            {couponSuccess && (
              <div className="bg-green-500/10 border border-green-500 text-green-500 p-2.5 text-xs rounded">
                ✓ {couponSuccess}
              </div>
            )}

            {couponError && (
              <div className="bg-red-500/10 border border-red-500 text-red-500 p-2.5 text-xs rounded">
                ⚠ {couponError}
              </div>
            )}

            <form onSubmit={handleCreateCoupon} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-[#8e9192] uppercase block font-bold">Coupon Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUMMER45"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-[#8e9192] uppercase block font-bold">Discount Type</label>
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'Percentage' | 'FixedAmount')}
                    className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs"
                  >
                    <option value="Percentage">Percentage (%)</option>
                    <option value="FixedAmount">Fixed (₹)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-[#8e9192] uppercase block font-bold">Value</label>
                  <input
                    type="number"
                    required
                    placeholder="25"
                    value={newCouponVal}
                    onChange={(e) => setNewCouponVal(e.target.value)}
                    className="w-full bg-[#18181c] text-white border border-white/10 rounded p-2 text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-white text-black py-2.5 font-bold uppercase text-[10px] font-label-caps tracking-widest hover:bg-gray-200 transition-all rounded mt-2"
              >
                Create Coupon Code
              </button>
            </form>
          </div>

          {/* Active coupons list */}
          <div className="md:col-span-2 bg-[#0e0e11] border border-white/10 p-5 rounded-lg">
            <span className="text-[10px] font-mono text-[#8e9192] block uppercase tracking-widest mb-4">
              ACTIVE WORKSHOP PROMOTION LISTINGS:
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {coupons.map((c) => (
                <div key={c.code} className="bg-black/40 border border-white/5 rounded p-3.5 flex justify-between items-center">
                  <div>
                    <span className="font-mono font-bold text-white text-[13px] tracking-wider block bg-[#1c1b20] py-1 px-2.5 border border-white/10 rounded inline-block">
                      {c.code}
                    </span>
                    <span className="text-[10px] text-[#8e9192] block mt-1 font-sans">
                      Type: {c.discountType === 'Percentage' ? `${c.value}% Off Basket Total` : `₹${c.value} Fixed Reduction`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] bg-green-500/15 text-green-400 font-bold px-2 py-0.5 rounded border border-green-500/20 uppercase">
                      Active
                    </span>
                    <button 
                      onClick={() => handleDeleteCoupon(c.code)}
                      className="text-[#8e9192] hover:text-red-500 transition-colors"
                      title="Delete Coupon"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}


      {/* TAB CONTENT: MONGO SCHEMA PARSER DETAILED BLOCK */}
      {activeTab === 'schema' && (
        <div className="bg-[#0e0e11] border border-white/10 p-6 rounded-lg space-y-6">
          <div className="border-b border-white/5 pb-4">
            <div className="flex items-center gap-2 text-green-400 font-mono text-xs">
              <Database className="w-4 h-4" />
              <span>MONGODB DESIGN SPECIFICATION EXCLUSIVE</span>
            </div>
            <h3 className="text-xl font-bold text-white uppercase mt-1">NIXON MERN SCHEMA MODEL MAPPING</h3>
            <p className="text-xs text-[#8e9192] mt-1 font-sans">
              As request is to implement MongoDB support, we engineered the local backend state schemas to map beautifully into standard Mongoose models. Below is the ready-to-run Mongoose JS code:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 leading-relaxed text-xs">
            {/* Model 1: Product Mongoose Spec */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-[#8e9192] block uppercase tracking-wider">
                1. PRODUCT SCHEMA (Product.model.ts)
              </span>
              <pre className="bg-black p-4 text-[#8aedff] border border-white/5 rounded text-[10px] font-mono overflow-auto max-h-[350px]">
{`const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  description: { type: String },
  images: [{ type: String }], // Array supporting multi-image loads
  colors: [{ type: String }],
  sizes: [{ type: String }],
  available: { type: Boolean, default: true },
  isCustomizable: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);`}
              </pre>
            </div>

            {/* Model 2: Order Mongoose Spec */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-[#8e9192] block uppercase tracking-wider">
                2. ORDER SCHEMA WITH TRANSACTION ID ENFORCE (Order.model.ts)
              </span>
              <pre className="bg-black p-4 text-[#c5a3ff] border border-white/5 rounded text-[10px] font-mono overflow-auto max-h-[350px]">
{`const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  customerEmail: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  shippingAddress: { type: String, required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    quantity: { type: Number, required: true, min: 1 },
    selectedColor: { type: String, required: true },
    selectedSize: { type: String, required: true },
    customDesign: {
      graphicUrl: { type: String }, // Sim S3 Path
      scale: { type: Number, default: 60 },
      positionY: { type: Number, default: 30 },
      positionX: { type: Number, default: 0 },
      opacity: { type: Number, default: 100 },
      printStyle: { type: String }
    }
  }],
  subtotal: { type: Number, required: true },
  discountApplied: { type: Number, default: 0 },
  total: { type: Number, required: true },
  couponCode: { type: String },
  paymentMethod: { type: String, default: 'UPI_QR' },
  transactionId: { type: String, required: true, unique: true }, // Enforce Transaction lock
  paymentVerified: { type: Boolean, default: false },
  status: { 
    type: String, 
    enum: ['Pending', 'Approved', 'Printing', 'Processing', 'Shipped', 'Cancelled'], 
    default: 'Pending' 
  },
  trackingNumber: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);`}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: MARKETING & ENGAGEMENT */}
      {activeTab === 'marketing' && (
        <div className="bg-[#0e0e11] border border-white/10 p-6 rounded-lg space-y-6">
          <div className="border-b border-white/5 pb-4">
            <div className="flex items-center gap-2 text-blue-400 font-mono text-xs">
              <Send className="w-4 h-4" />
              <span className="uppercase tracking-widest">Email Campaigns Engine</span>
            </div>
            <h3 className="text-xl font-bold text-white uppercase mt-1">Bulk Promotional Offers</h3>
            <p className="text-xs text-[#8e9192] mt-1 font-sans">
              Send promotional emails to all customers who have placed an order.
            </p>
          </div>

          <div className="max-w-2xl">
            {marketingStatus && (
              <div className="bg-green-500/10 border border-green-500 text-green-500 p-3 text-sm rounded mb-4">
                ✓ {marketingStatus}
              </div>
            )}

            {marketingError && (
              <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 text-sm rounded mb-4">
                ⚠ {marketingError}
              </div>
            )}

            <form onSubmit={handleSendMarketingEmail} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs text-[#8e9192] uppercase font-bold tracking-widest">Email Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Diwali Offer! 20% off on all Security Cameras"
                  value={marketingSubject}
                  onChange={(e) => setMarketingSubject(e.target.value)}
                  className="w-full bg-[#131414] border border-[#444748] text-white p-3 rounded focus:outline-none focus:border-white transition-colors text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-[#8e9192] uppercase font-bold tracking-widest">Message (HTML Supported)</label>
                <textarea
                  required
                  placeholder="<h2>Special Offer!</h2><p>Get the best deals...</p>"
                  value={marketingMessage}
                  onChange={(e) => setMarketingMessage(e.target.value)}
                  className="w-full bg-[#131414] border border-[#444748] text-white p-3 rounded focus:outline-none focus:border-white transition-colors text-sm min-h-[200px]"
                />
              </div>

              <button
                type="submit"
                disabled={isSendingEmail}
                className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-widest text-xs py-3 px-8 rounded transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSendingEmail ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending Emails...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send Bulk Email
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

    </section>
  );
}
