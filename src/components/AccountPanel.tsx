import { useEffect, useState } from 'react';
import { type User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { LogOut, Minus, Pencil, Plus, Store, Trash2, User as UserIcon } from 'lucide-react';
import {
  CATEGORY_LABELS,
  clampNum,
  cleanStr,
  DATE_PATTERN,
  EMAIL_PATTERN,
  type FlowerCategory,
  type FlowerListing,
  type FlowerUnit,
  formatCurrency,
  formatRelativeTime,
  makeSafeId,
  ORDER_STATUS_LABELS,
  type OrderRecord,
  type OrderStatus,
  PHOTO_ASSETS,
  PHOTO_KEY_LABELS,
  type PhotoKey,
  type SellerProfile,
  todayIsoDate,
  UNIT_LABELS,
  type UserProfile,
  type UserRole,
} from '../types';
import { db, formatFriendlyError, handleFirestoreError, OperationType } from '../lib/firebase';
import { SafeImage } from './SafeImage';

interface AccountPanelProps {
  authUser: User | null;
  userProfile: UserProfile | null;
  sellerProfile: SellerProfile | null;
  myFlowers: FlowerListing[];
  buyerOrders: OrderRecord[];
  sellerOrders: OrderRecord[];
  onSignIn: () => void;
  onSignOut: () => void;
  onProfileSaved: (profile: UserProfile) => void;
  onSellerSaved: (seller: SellerProfile) => void;
  onNotify: (message: string) => void;
  preferSellerSetup?: boolean;
}

interface FlowerFormState {
  editingId: string | null;
  name: string;
  variety: string;
  category: FlowerCategory;
  unit: FlowerUnit;
  pricePerUnit: string;
  previousPrice: string;
  availableQty: string;
  isAvailable: boolean;
  freshnessNote: string;
  harvestDate: string;
  origin: string;
  imageKey: PhotoKey;
}

const EMPTY_FLOWER_FORM = (): FlowerFormState => ({
  editingId: null,
  name: '',
  variety: '',
  category: 'roses',
  unit: 'bunch',
  pricePerUnit: '',
  previousPrice: '0',
  availableQty: '25',
  isAvailable: true,
  freshnessNote: 'Fresh morning harvest',
  harvestDate: todayIsoDate(),
  origin: '',
  imageKey: 'roses',
});

export function AccountPanel({
  authUser,
  userProfile,
  sellerProfile,
  myFlowers,
  buyerOrders,
  sellerOrders,
  onSignIn,
  onSignOut,
  onProfileSaved,
  onSellerSaved,
  onNotify,
  preferSellerSetup = false,
}: AccountPanelProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    preferSellerSetup ? 'seller' : 'consumer'
  );
  const [sellerTab, setSellerTab] = useState<'inventory' | 'orders' | 'shop'>('inventory');
  const [consumerTab, setConsumerTab] = useState<'orders' | 'profile'>('orders');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showFlowerModal, setShowFlowerModal] = useState(false);
  const [flowerForm, setFlowerForm] = useState<FlowerFormState>(EMPTY_FLOWER_FORM);
  const [inlinePriceDrafts, setInlinePriceDrafts] = useState<Record<string, string>>({});

  // Onboarding / Profile fields
  const [displayName, setDisplayName] = useState(
    userProfile?.displayName || authUser?.displayName || ''
  );
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(userProfile?.deliveryAddress || '');
  const [preferredArea, setPreferredArea] = useState(userProfile?.preferredArea || '');

  // Seller shop fields
  const [shopName, setShopName] = useState(sellerProfile?.shopName || '');
  const [ownerName, setOwnerName] = useState(
    sellerProfile?.ownerName || userProfile?.displayName || authUser?.displayName || ''
  );
  const [marketArea, setMarketArea] = useState(sellerProfile?.marketArea || '');
  const [city, setCity] = useState(sellerProfile?.city || '');
  const [stallAddress, setStallAddress] = useState(sellerProfile?.stallAddress || '');
  const [businessPhone, setBusinessPhone] = useState(sellerProfile?.businessPhone || '');
  const [businessEmail, setBusinessEmail] = useState(
    sellerProfile?.businessEmail || authUser?.email || ''
  );
  const [operatingHours, setOperatingHours] = useState(
    sellerProfile?.operatingHours || '5:30 AM – 8:00 PM'
  );
  const [specialtiesText, setSpecialtiesText] = useState(
    sellerProfile?.specialties?.join(', ') || 'Roses, Marigolds, Garlands'
  );
  const [deliveryAvailable, setDeliveryAvailable] = useState(
    sellerProfile?.deliveryAvailable ?? true
  );
  const [deliveryRadiusKm, setDeliveryRadiusKm] = useState(
    String(sellerProfile?.deliveryRadiusKm ?? 10)
  );
  const [acceptsWholesale, setAcceptsWholesale] = useState(
    sellerProfile?.acceptsWholesale ?? true
  );
  const [minimumOrderAmount, setMinimumOrderAmount] = useState(
    String(sellerProfile?.minimumOrderAmount ?? 200)
  );
  const [bio, setBio] = useState(sellerProfile?.bio || '');
  const [photoKey, setPhotoKey] = useState<PhotoKey>(sellerProfile?.photoKey || 'studio');
  const [isOpenToday, setIsOpenToday] = useState(sellerProfile?.isOpenToday ?? true);
  const [upgradeMode, setUpgradeMode] = useState(false);

  // Hydrate user fields when profile finishes loading
  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName);
      setPhone(userProfile.phone);
      setDeliveryAddress(userProfile.deliveryAddress);
      setPreferredArea(userProfile.preferredArea);
    } else if (authUser) {
      setDisplayName((prev) => prev || authUser.displayName || '');
    }
  }, [userProfile, authUser]);

  // Hydrate seller shop fields when seller profile loads
  useEffect(() => {
    if (sellerProfile) {
      setShopName(sellerProfile.shopName);
      setOwnerName(sellerProfile.ownerName);
      setMarketArea(sellerProfile.marketArea);
      setCity(sellerProfile.city);
      setStallAddress(sellerProfile.stallAddress);
      setBusinessPhone(sellerProfile.businessPhone);
      setBusinessEmail(sellerProfile.businessEmail);
      setOperatingHours(sellerProfile.operatingHours);
      setSpecialtiesText(sellerProfile.specialties.join(', '));
      setDeliveryAvailable(sellerProfile.deliveryAvailable);
      setDeliveryRadiusKm(String(sellerProfile.deliveryRadiusKm));
      setAcceptsWholesale(sellerProfile.acceptsWholesale);
      setMinimumOrderAmount(String(sellerProfile.minimumOrderAmount));
      setBio(sellerProfile.bio);
      setPhotoKey(sellerProfile.photoKey);
      setIsOpenToday(sellerProfile.isOpenToday);
    } else if (authUser) {
      setBusinessEmail((prev) => prev || authUser.email || '');
      setOwnerName((prev) => prev || userProfile?.displayName || authUser.displayName || '');
    }
  }, [sellerProfile, authUser, userProfile]);

  useEffect(() => {
    if (preferSellerSetup) {
      setSelectedRole('seller');
    }
  }, [preferSellerSetup]);

  // Sync forms when entering shop edit tab
  const openShopEditor = () => {
    if (sellerProfile) {
      setShopName(sellerProfile.shopName);
      setOwnerName(sellerProfile.ownerName);
      setMarketArea(sellerProfile.marketArea);
      setCity(sellerProfile.city);
      setStallAddress(sellerProfile.stallAddress);
      setBusinessPhone(sellerProfile.businessPhone);
      setBusinessEmail(sellerProfile.businessEmail);
      setOperatingHours(sellerProfile.operatingHours);
      setSpecialtiesText(sellerProfile.specialties.join(', '));
      setDeliveryAvailable(sellerProfile.deliveryAvailable);
      setDeliveryRadiusKm(String(sellerProfile.deliveryRadiusKm));
      setAcceptsWholesale(sellerProfile.acceptsWholesale);
      setMinimumOrderAmount(String(sellerProfile.minimumOrderAmount));
      setBio(sellerProfile.bio);
      setPhotoKey(sellerProfile.photoKey);
      setIsOpenToday(sellerProfile.isOpenToday);
    }
    setSellerTab('shop');
  };

  // Signed-out view
  if (!authUser) {
    return (
      <section className="max-w-4xl mx-auto px-5 md:px-8 py-16">
        <div className="bg-white border border-[#e4dfd6] rounded-lg overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 bg-[#f2efea]">
            <SafeImage
              src={PHOTO_ASSETS.studio}
              alt="Florist preparing fresh bouquets"
              fallbackTitle="PetalKart Accounts"
              className="w-full h-full min-h-[260px] object-cover"
            />
          </div>
          <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-center space-y-5">
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#1a201d] text-balance">
                Sign in to PetalKart
              </h1>
              <p className="mt-2 text-sm text-[#56605a] leading-relaxed">
                Create a free account with Google to manage your flower stall and post live daily
                prices, or save your delivery details and track orders as a consumer.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#56605a]">
              <div className="p-3.5 bg-[#faf9f7] border border-[#e4dfd6] rounded-md">
                <p className="font-semibold text-[#1a201d] mb-1">For Flower Sellers</p>
                <p>Publish shop details, daily rates, stock counts, and manage orders.</p>
              </div>
              <div className="p-3.5 bg-[#faf9f7] border border-[#e4dfd6] rounded-md">
                <p className="font-semibold text-[#1a201d] mb-1">For Consumers</p>
                <p>Compare live prices across stalls and place delivery or pickup orders.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="w-full sm:w-auto self-start px-6 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleSaveUserOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const uid = authUser.uid;
    const email = authUser.email ?? '';
    if (!email || !EMAIL_PATTERN.test(email)) {
      setErrorMsg('A verified Google email address is required.');
      return;
    }

    const name = cleanStr(displayName || authUser.displayName || 'PetalKart User', 80);
    const cleanedPhone = cleanStr(phone, 24);
    const cleanedAddress = cleanStr(deliveryAddress, 240);
    const cleanedArea = cleanStr(preferredArea, 80);

    setBusy(true);
    try {
      const payload = {
        uid,
        role: selectedRole,
        displayName: name,
        email: cleanStr(email, 120),
        phone: cleanedPhone,
        deliveryAddress: cleanedAddress,
        preferredArea: cleanedArea,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', uid), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
      }
      onProfileSaved({
        uid,
        role: selectedRole,
        displayName: name,
        email: cleanStr(email, 120),
        phone: cleanedPhone,
        deliveryAddress: cleanedAddress,
        preferredArea: cleanedArea,
        createdAt: null,
        updatedAt: null,
      });
      onNotify(
        selectedRole === 'seller'
          ? 'Account created. Now complete your flower shop profile.'
          : 'Welcome to PetalKart! Your buyer account is ready.'
      );
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateConsumerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setErrorMsg('');
    const uid = authUser.uid;
    const name = cleanStr(displayName || userProfile.displayName, 80);
    if (name.length < 1) {
      setErrorMsg('Name cannot be empty.');
      return;
    }

    setBusy(true);
    try {
      const updates = {
        displayName: name,
        phone: cleanStr(phone, 24),
        deliveryAddress: cleanStr(deliveryAddress, 240),
        preferredArea: cleanStr(preferredArea, 80),
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'users', uid), updates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
      onProfileSaved({
        ...userProfile,
        displayName: name,
        phone: cleanStr(phone, 24),
        deliveryAddress: cleanStr(deliveryAddress, 240),
        preferredArea: cleanStr(preferredArea, 80),
      });
      onNotify('Profile saved.');
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSellerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const uid = authUser.uid;

    const cleanedShop = cleanStr(shopName, 80);
    const cleanedOwner = cleanStr(ownerName, 80);
    const cleanedMarket = cleanStr(marketArea, 60);
    const cleanedCity = cleanStr(city, 60);
    const cleanedAddress = cleanStr(stallAddress, 200);
    const cleanedPhone = cleanStr(businessPhone, 24);
    const cleanedEmail = cleanStr(businessEmail, 120);
    const cleanedHours = cleanStr(operatingHours, 80);
    const cleanedBio = cleanStr(bio, 400);
    const specialties = specialtiesText
      .split(',')
      .map((s) => cleanStr(s, 40))
      .filter((s) => s.length > 0)
      .slice(0, 8);
    const radius = clampNum(Number(deliveryRadiusKm), 0, 100);
    const minOrder = clampNum(Number(minimumOrderAmount), 0, 100000);

    if (cleanedShop.length < 2) return setErrorMsg('Enter a shop name (at least 2 characters).');
    if (cleanedOwner.length < 2) return setErrorMsg('Enter the owner name.');
    if (cleanedMarket.length < 2) return setErrorMsg('Enter your market area or neighborhood.');
    if (cleanedCity.length < 2) return setErrorMsg('Enter your city.');
    if (cleanedAddress.length < 4) return setErrorMsg('Enter your full stall or shop address.');
    if (cleanedPhone.length < 6) return setErrorMsg('Enter a valid business phone number.');
    if (cleanedEmail && !EMAIL_PATTERN.test(cleanedEmail)) {
      return setErrorMsg('Enter a valid business email address or leave it blank.');
    }

    setBusy(true);
    try {
      // Upgrade consumer user doc to seller first if needed
      if (userProfile && userProfile.role !== 'seller') {
        try {
          await updateDoc(doc(db, 'users', uid), {
            role: 'seller',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
        onProfileSaved({ ...userProfile, role: 'seller' });
      }

      const commonData = {
        sellerId: uid,
        shopName: cleanedShop,
        ownerName: cleanedOwner,
        marketArea: cleanedMarket,
        city: cleanedCity,
        stallAddress: cleanedAddress,
        businessPhone: cleanedPhone,
        businessEmail: cleanedEmail,
        operatingHours: cleanedHours,
        specialties,
        deliveryAvailable,
        deliveryRadiusKm: radius,
        acceptsWholesale,
        minimumOrderAmount: minOrder,
        bio: cleanedBio,
        photoKey,
        isOpenToday,
      };

      if (sellerProfile) {
        try {
          await updateDoc(doc(db, 'sellers', uid), {
            ...commonData,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `sellers/${uid}`);
        }
      } else {
        try {
          await setDoc(doc(db, 'sellers', uid), {
            ...commonData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `sellers/${uid}`);
        }
      }

      onSellerSaved({
        ...commonData,
        createdAt: sellerProfile?.createdAt ?? null,
        updatedAt: null,
      });
      setUpgradeMode(false);
      setSellerTab('inventory');
      onNotify(sellerProfile ? 'Shop details updated.' : 'Your flower shop is now live on PetalKart!');
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleShopOpen = async () => {
    if (!sellerProfile) return;
    const next = !sellerProfile.isOpenToday;
    try {
      await updateDoc(doc(db, 'sellers', sellerProfile.sellerId), {
        isOpenToday: next,
        updatedAt: serverTimestamp(),
      });
      onSellerSaved({ ...sellerProfile, isOpenToday: next });
      onNotify(next ? 'Shop marked Open Today.' : 'Shop marked Closed Today.');
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
      handleFirestoreError(err, OperationType.UPDATE, `sellers/${sellerProfile.sellerId}`);
    }
  };

  const openNewFlowerForm = () => {
    setErrorMsg('');
    setFlowerForm(EMPTY_FLOWER_FORM());
    setShowFlowerModal(true);
  };

  const openEditFlowerForm = (f: FlowerListing) => {
    setErrorMsg('');
    setFlowerForm({
      editingId: f.flowerId,
      name: f.name,
      variety: f.variety,
      category: f.category,
      unit: f.unit,
      pricePerUnit: String(f.pricePerUnit),
      previousPrice: String(f.previousPrice),
      availableQty: String(f.availableQty),
      isAvailable: f.isAvailable,
      freshnessNote: f.freshnessNote,
      harvestDate: f.harvestDate,
      origin: f.origin,
      imageKey: f.imageKey,
    });
    setShowFlowerModal(true);
  };

  const handleSaveFlower = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerProfile) return;
    setErrorMsg('');

    const cleanedName = cleanStr(flowerForm.name, 80);
    const cleanedVariety = cleanStr(flowerForm.variety, 60);
    const price = clampNum(Number(flowerForm.pricePerUnit), 1, 100000);
    const prevPrice = clampNum(Number(flowerForm.previousPrice), 0, 100000);
    const qty = clampNum(Number(flowerForm.availableQty), 0, 100000);
    const harvestDate = DATE_PATTERN.test(flowerForm.harvestDate)
      ? flowerForm.harvestDate
      : todayIsoDate();

    if (cleanedName.length < 2) return setErrorMsg('Enter a flower name.');
    if (!Number.isFinite(Number(flowerForm.pricePerUnit)) || Number(flowerForm.pricePerUnit) < 1) {
      return setErrorMsg('Enter a valid price of at least ₹1.');
    }

    setBusy(true);
    try {
      const id = flowerForm.editingId ?? makeSafeId('flw');
      const existing = flowerForm.editingId
        ? myFlowers.find((item) => item.flowerId === flowerForm.editingId)
        : undefined;
      const computedPrev =
        existing && existing.pricePerUnit !== price ? existing.pricePerUnit : prevPrice;

      const common = {
        shopName: cleanStr(sellerProfile.shopName, 80),
        marketArea: cleanStr(sellerProfile.marketArea, 60),
        name: cleanedName,
        variety: cleanedVariety,
        category: flowerForm.category,
        unit: flowerForm.unit,
        pricePerUnit: price,
        previousPrice: computedPrev,
        availableQty: Math.round(qty),
        isAvailable: qty > 0 ? flowerForm.isAvailable : false,
        freshnessNote: cleanStr(flowerForm.freshnessNote, 120),
        harvestDate,
        origin: cleanStr(flowerForm.origin, 80),
        imageKey: flowerForm.imageKey,
      };

      if (existing) {
        try {
          await updateDoc(doc(db, 'flowers', id), {
            ...common,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `flowers/${id}`);
        }
        onNotify(`${cleanedName} updated at ${formatCurrency(price)}.`);
      } else {
        try {
          await setDoc(doc(db, 'flowers', id), {
            flowerId: id,
            sellerId: authUser.uid,
            ...common,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `flowers/${id}`);
        }
        onNotify(`${cleanedName} published to the live price board.`);
      }

      setShowFlowerModal(false);
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleQuickPriceUpdate = async (flower: FlowerListing) => {
    const raw = inlinePriceDrafts[flower.flowerId];
    if (raw === undefined) return;
    const nextPrice = Number(raw);
    if (!Number.isFinite(nextPrice) || nextPrice < 1 || nextPrice > 100000) {
      setErrorMsg('Enter a valid price between ₹1 and ₹1,00,000.');
      return;
    }
    if (nextPrice === flower.pricePerUnit) return;

    try {
      await updateDoc(doc(db, 'flowers', flower.flowerId), {
        previousPrice: flower.pricePerUnit,
        pricePerUnit: nextPrice,
        updatedAt: serverTimestamp(),
      });
      setInlinePriceDrafts((prev) => {
        const next = { ...prev };
        delete next[flower.flowerId];
        return next;
      });
      onNotify(`${flower.name} live price updated to ${formatCurrency(nextPrice)}.`);
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
      handleFirestoreError(err, OperationType.UPDATE, `flowers/${flower.flowerId}`);
    }
  };

  const handleAdjustStock = async (flower: FlowerListing, delta: number) => {
    const nextQty = Math.max(0, Math.min(100000, flower.availableQty + delta));
    try {
      await updateDoc(doc(db, 'flowers', flower.flowerId), {
        availableQty: nextQty,
        isAvailable: nextQty > 0,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
      handleFirestoreError(err, OperationType.UPDATE, `flowers/${flower.flowerId}`);
    }
  };

  const handleToggleAvailability = async (flower: FlowerListing) => {
    try {
      await updateDoc(doc(db, 'flowers', flower.flowerId), {
        isAvailable: !flower.isAvailable,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
      handleFirestoreError(err, OperationType.UPDATE, `flowers/${flower.flowerId}`);
    }
  };

  const handleDeleteFlower = async (flower: FlowerListing) => {
    try {
      await deleteDoc(doc(db, 'flowers', flower.flowerId));
      onNotify(`Removed ${flower.name}.`);
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
      handleFirestoreError(err, OperationType.DELETE, `flowers/${flower.flowerId}`);
    }
  };

  const handlePublishStarterCatalog = async () => {
    if (!sellerProfile || busy) return;
    setBusy(true);
    setErrorMsg('');
    const today = todayIsoDate();
    const starters: Array<Omit<FlowerListing, 'flowerId' | 'sellerId' | 'shopName' | 'marketArea' | 'createdAt' | 'updatedAt'>> = [
      {
        name: 'Long-Stem Red Roses',
        variety: 'Dutch Grade A (20 stems)',
        category: 'roses',
        unit: 'bunch',
        pricePerUnit: 160,
        previousPrice: 175,
        availableQty: 40,
        isAvailable: true,
        freshnessNote: 'Cut at dawn, cold-packed',
        harvestDate: today,
        origin: 'Hosur Farms',
        imageKey: 'roses',
      },
      {
        name: 'Saffron Marigolds',
        variety: 'Fresh Loose & Garland Grade',
        category: 'marigolds',
        unit: 'kg',
        pricePerUnit: 90,
        previousPrice: 80,
        availableQty: 65,
        isAvailable: true,
        freshnessNote: 'Firm buds ready for weaving',
        harvestDate: today,
        origin: 'Local Growers Collective',
        imageKey: 'marigolds',
      },
      {
        name: 'White Oriental Lilies',
        variety: 'Fragrant Double Bloom',
        category: 'lilies_jasmine',
        unit: 'bunch',
        pricePerUnit: 280,
        previousPrice: 280,
        availableQty: 18,
        isAvailable: true,
        freshnessNote: '3–4 buds per stem',
        harvestDate: today,
        origin: 'Highland Greenhouse',
        imageKey: 'lilies',
      },
      {
        name: 'Sunflower & Chamomile Bundle',
        variety: 'Hand-tied with Eucalyptus',
        category: 'bouquets',
        unit: 'bouquet',
        pricePerUnit: 220,
        previousPrice: 200,
        availableQty: 22,
        isAvailable: true,
        freshnessNote: 'Kraft paper wrapped to order',
        harvestDate: today,
        origin: 'City Market Studio',
        imageKey: 'sunflowers',
      },
    ];

    try {
      const batch = writeBatch(db);
      for (const s of starters) {
        const id = makeSafeId('flw');
        batch.set(doc(db, 'flowers', id), {
          flowerId: id,
          sellerId: authUser.uid,
          shopName: cleanStr(sellerProfile.shopName, 80),
          marketArea: cleanStr(sellerProfile.marketArea, 60),
          ...s,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      onNotify('Published 4 starter daily flower listings to your shop.');
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
      handleFirestoreError(err, OperationType.WRITE, 'flowers');
    } finally {
      setBusy(false);
    }
  };

  const handleOrderStatus = async (order: OrderRecord, nextStatus: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      onNotify(`Order updated to ${ORDER_STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      setErrorMsg(formatFriendlyError(err));
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  // STEP 1: Role & User Onboarding
  if (!userProfile) {
    return (
      <section className="max-w-2xl mx-auto px-5 md:px-8 py-14">
        <div className="bg-white border border-[#e4dfd6] rounded-lg p-8 space-y-6">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#1a201d]">
              Set up your PetalKart account
            </h1>
            <p className="text-sm text-[#56605a] mt-1">
              Signed in as {authUser.email}. Choose how you will use PetalKart.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSelectedRole('consumer')}
              className={`p-5 rounded-lg border text-left transition-colors cursor-pointer ${
                selectedRole === 'consumer'
                  ? 'border-[#1e3a2f] bg-[#eaf0ec]'
                  : 'border-[#e4dfd6] bg-white hover:border-[#1a201d]/40'
              }`}
            >
              <UserIcon className="h-5 w-5 text-[#1e3a2f] mb-2" />
              <div className="font-semibold text-[#1a201d]">Join as Consumer</div>
              <p className="text-xs text-[#56605a] mt-1 leading-relaxed">
                Check daily flower rates, discover sellers, and place orders.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('seller')}
              className={`p-5 rounded-lg border text-left transition-colors cursor-pointer ${
                selectedRole === 'seller'
                  ? 'border-[#1e3a2f] bg-[#eaf0ec]'
                  : 'border-[#e4dfd6] bg-white hover:border-[#1a201d]/40'
              }`}
            >
              <Store className="h-5 w-5 text-[#1e3a2f] mb-2" />
              <div className="font-semibold text-[#1a201d]">Register as Flower Seller</div>
              <p className="text-xs text-[#56605a] mt-1 leading-relaxed">
                List full shop details, post live prices, and receive direct orders.
              </p>
            </button>
          </div>

          <form onSubmit={handleSaveUserOnboarding} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#56605a] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#56605a] mb-1">Phone Number</label>
                <input
                  type="tel"
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#56605a] mb-1">Preferred Market Area</label>
              <input
                type="text"
                maxLength={80}
                value={preferredArea}
                onChange={(e) => setPreferredArea(e.target.value)}
                placeholder="e.g., Dadar Flower Market, KR Market"
                className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
              />
            </div>
            {selectedRole === 'consumer' && (
              <div>
                <label className="block text-xs text-[#56605a] mb-1">Default Delivery Address</label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Optional — speeds up checkout"
                  className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
                />
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-[#9f2d3c] bg-[#fdf2f3] border border-[#f5d0d4] rounded-md p-3">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={onSignOut}
                className="text-xs text-[#56605a] hover:text-[#1a201d] cursor-pointer"
              >
                Sign out
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] disabled:opacity-60 cursor-pointer"
              >
                {busy
                  ? 'Saving...'
                  : selectedRole === 'seller'
                    ? 'Continue to shop setup'
                    : 'Complete buyer profile'}
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  // Seller Shop Setup Form (used on initial seller registration, consumer upgrade, or Shop Profile edit)
  const renderSellerShopForm = (isEdit: boolean) => (
    <form onSubmit={handleSaveSellerProfile} className="space-y-5 bg-white border border-[#e4dfd6] rounded-lg p-6 md:p-8">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#1a201d]">
          {isEdit ? 'Edit Shop Details' : 'Register Your Flower Shop'}
        </h2>
        <p className="text-sm text-[#56605a] mt-1">
          All details below appear publicly in the PetalKart Seller Directory so customers can
          locate, call, and order from your stall.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Shop / Stall Name *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="e.g., Lakshmi Fresh Blooms"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Owner / Florist Name *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="Full name"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Market Area / Neighborhood *</label>
          <input
            type="text"
            required
            maxLength={60}
            value={marketArea}
            onChange={(e) => setMarketArea(e.target.value)}
            placeholder="e.g., KR Market East Wing"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">City *</label>
          <input
            type="text"
            required
            maxLength={60}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., Bengaluru"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-[#56605a] mb-1">Full Stall / Shop Address *</label>
          <input
            type="text"
            required
            maxLength={200}
            value={stallAddress}
            onChange={(e) => setStallAddress(e.target.value)}
            placeholder="Stall number, lane, street, landmark, postal code"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Business Phone *</label>
          <input
            type="tel"
            required
            maxLength={24}
            value={businessPhone}
            onChange={(e) => setBusinessPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Business Email (optional)</label>
          <input
            type="email"
            maxLength={120}
            value={businessEmail}
            onChange={(e) => setBusinessEmail(e.target.value)}
            placeholder="shop@example.com"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Operating Hours *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={operatingHours}
            onChange={(e) => setOperatingHours(e.target.value)}
            placeholder="5:30 AM – 8:00 PM"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Shop Cover Photo</label>
          <select
            value={photoKey}
            onChange={(e) => setPhotoKey(e.target.value as PhotoKey)}
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md bg-white focus:outline-none focus:border-[#1e3a2f]"
          >
            {(Object.keys(PHOTO_KEY_LABELS) as PhotoKey[]).map((key) => (
              <option key={key} value={key}>
                {PHOTO_KEY_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-[#56605a] mb-1">
            Specialties (comma-separated, up to 8)
          </label>
          <input
            type="text"
            maxLength={240}
            value={specialtiesText}
            onChange={(e) => setSpecialtiesText(e.target.value)}
            placeholder="Roses, Marigolds, Wedding Garlands, Jasmine"
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Minimum Order Value (₹)</label>
          <input
            type="number"
            min={0}
            max={100000}
            value={minimumOrderAmount}
            onChange={(e) => setMinimumOrderAmount(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#56605a] mb-1">Delivery Radius (km)</label>
          <input
            type="number"
            min={0}
            max={100}
            disabled={!deliveryAvailable}
            value={deliveryRadiusKm}
            onChange={(e) => setDeliveryRadiusKm(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f] disabled:bg-[#f2efea]"
          />
        </div>
        <div className="md:col-span-2 flex flex-wrap gap-6 pt-1 text-sm text-[#1a201d]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={deliveryAvailable}
              onChange={(e) => setDeliveryAvailable(e.target.checked)}
              className="h-4 w-4 accent-[#1e3a2f]"
            />
            Local delivery available
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsWholesale}
              onChange={(e) => setAcceptsWholesale(e.target.checked)}
              className="h-4 w-4 accent-[#1e3a2f]"
            />
            Accepts wholesale &amp; event orders
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isOpenToday}
              onChange={(e) => setIsOpenToday(e.target.checked)}
              className="h-4 w-4 accent-[#1e3a2f]"
            />
            Open today
          </label>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-[#56605a] mb-1">About Your Shop &amp; Sourcing</label>
          <textarea
            rows={3}
            maxLength={400}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your farms, morning cut times, or garland specialties..."
            className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md focus:outline-none focus:border-[#1e3a2f]"
          />
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs text-[#9f2d3c] bg-[#fdf2f3] border border-[#f5d0d4] rounded-md p-3">
          {errorMsg}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        {upgradeMode && (
          <button
            type="button"
            onClick={() => setUpgradeMode(false)}
            className="px-4 py-2 text-sm border border-[#e4dfd6] rounded-md cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="px-6 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Saving...' : isEdit ? 'Save shop profile' : 'Publish shop profile'}
        </button>
      </div>
    </form>
  );

  // Seller chosen role but no shop doc yet (or consumer upgrading to seller)
  if ((userProfile.role === 'seller' && !sellerProfile) || upgradeMode) {
    return (
      <section className="max-w-4xl mx-auto px-5 md:px-8 py-12">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#56605a]">{userProfile.email}</p>
            <h1 className="font-display text-3xl font-semibold text-[#1a201d]">
              Seller Onboarding
            </h1>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-sm text-[#56605a] hover:text-[#1a201d] cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
        {renderSellerShopForm(false)}
      </section>
    );
  }

  // SELLER STUDIO
  if (userProfile.role === 'seller' && sellerProfile) {
    const pendingOrderCount = sellerOrders.filter((o) => o.status === 'pending').length;

    return (
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-12 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#e4dfd6]">
          <div>
            <p className="text-xs text-[#56605a]">
              Seller Studio · {sellerProfile.marketArea}, {sellerProfile.city} ·{' '}
              <span className={sellerProfile.isOpenToday ? 'text-[#1e3a2f] font-medium' : 'text-[#9f2d3c]'}>
                {sellerProfile.isOpenToday ? 'Open today' : 'Closed today'}
              </span>
            </p>
            <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold text-[#1a201d]">
              {sellerProfile.shopName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleShopOpen}
              className="px-3.5 py-2 text-xs font-medium border border-[#e4dfd6] bg-white rounded-md hover:border-[#1e3a2f] cursor-pointer whitespace-nowrap"
            >
              {sellerProfile.isOpenToday ? 'Mark closed' : 'Mark open today'}
            </button>
            <button
              type="button"
              onClick={openNewFlowerForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> Add daily flower
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#56605a] hover:text-[#1a201d] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>

        {/* Studio tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#f2efea] rounded-md w-fit">
          <button
            type="button"
            onClick={() => setSellerTab('inventory')}
            className={`px-4 py-2 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
              sellerTab === 'inventory'
                ? 'bg-white text-[#1a201d] shadow-xs'
                : 'text-[#56605a] hover:text-[#1a201d]'
            }`}
          >
            Live Prices &amp; Stock ({myFlowers.length})
          </button>
          <button
            type="button"
            onClick={() => setSellerTab('orders')}
            className={`px-4 py-2 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
              sellerTab === 'orders'
                ? 'bg-white text-[#1a201d] shadow-xs'
                : 'text-[#56605a] hover:text-[#1a201d]'
            }`}
          >
            Incoming Orders ({sellerOrders.length}
            {pendingOrderCount > 0 ? `, ${pendingOrderCount} new` : ''})
          </button>
          <button
            type="button"
            onClick={openShopEditor}
            className={`px-4 py-2 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
              sellerTab === 'shop'
                ? 'bg-white text-[#1a201d] shadow-xs'
                : 'text-[#56605a] hover:text-[#1a201d]'
            }`}
          >
            Shop Profile
          </button>
        </div>

        {errorMsg && (
          <p className="text-xs text-[#9f2d3c] bg-[#fdf2f3] border border-[#f5d0d4] rounded-md p-3">
            {errorMsg}
          </p>
        )}

        {sellerTab === 'inventory' && (
          <div className="space-y-4">
            {myFlowers.length === 0 ? (
              <div className="bg-white border border-[#e4dfd6] rounded-lg p-10 text-center space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#1a201d]">
                  Publish your first daily flower rates
                </h2>
                <p className="text-sm text-[#56605a] max-w-md mx-auto">
                  Add flowers individually with your morning prices, or publish a starter set of 4
                  common market flowers and edit their prices anytime.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={openNewFlowerForm}
                    className="px-5 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] cursor-pointer"
                  >
                    Add flower listing
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handlePublishStarterCatalog}
                    className="px-5 py-2.5 text-sm font-medium border border-[#e4dfd6] bg-white text-[#1a201d] rounded-md hover:border-[#1e3a2f] disabled:opacity-50 cursor-pointer"
                  >
                    Publish 4 starter flowers
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-[#e4dfd6] rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#e4dfd6] bg-[#f2efea]/60 text-xs font-medium text-[#56605a]">
                        <th className="py-3 px-4">Flower</th>
                        <th className="py-3 px-4">Live Price (₹)</th>
                        <th className="py-3 px-4">Stock Qty</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Updated</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e4dfd6] text-sm">
                      {myFlowers.map((flower) => {
                        const draftVal =
                          inlinePriceDrafts[flower.flowerId] ?? String(flower.pricePerUnit);
                        const dirty =
                          inlinePriceDrafts[flower.flowerId] !== undefined &&
                          Number(draftVal) !== flower.pricePerUnit;

                        return (
                          <tr key={flower.flowerId} className="hover:bg-[#faf9f7]">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#1a201d]">{flower.name}</div>
                              <div className="text-xs text-[#56605a]">
                                {CATEGORY_LABELS[flower.category]} · per {UNIT_LABELS[flower.unit]}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={1}
                                  max={100000}
                                  aria-label={`Price for ${flower.name}`}
                                  value={draftVal}
                                  onChange={(e) =>
                                    setInlinePriceDrafts((prev) => ({
                                      ...prev,
                                      [flower.flowerId]: e.target.value,
                                    }))
                                  }
                                  className="w-24 px-2.5 py-1.5 text-sm font-mono border border-[#e4dfd6] rounded bg-white tabular-nums"
                                />
                                {dirty && (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickPriceUpdate(flower)}
                                    className="px-2.5 py-1.5 text-xs font-medium bg-[#1e3a2f] text-white rounded cursor-pointer whitespace-nowrap"
                                  >
                                    Update
                                  </button>
                                )}
                              </div>
                              {flower.previousPrice > 0 && (
                                <p className="text-[11px] text-[#56605a] mt-0.5 tabular-nums">
                                  Prev: {formatCurrency(flower.previousPrice)}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="inline-flex items-center border border-[#e4dfd6] rounded bg-white">
                                <button
                                  type="button"
                                  aria-label="Decrease stock by 5"
                                  onClick={() => handleAdjustStock(flower, -5)}
                                  className="px-2 py-1 hover:bg-[#f2efea] cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="px-2.5 font-mono text-xs tabular-nums">
                                  {flower.availableQty}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase stock by 5"
                                  onClick={() => handleAdjustStock(flower, 5)}
                                  className="px-2 py-1 hover:bg-[#f2efea] cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => handleToggleAvailability(flower)}
                                className={`text-xs font-medium underline underline-offset-4 cursor-pointer ${
                                  flower.isAvailable && flower.availableQty > 0
                                    ? 'text-[#1e3a2f]'
                                    : 'text-[#9f2d3c]'
                                }`}
                              >
                                {flower.isAvailable && flower.availableQty > 0
                                  ? 'Available'
                                  : 'Sold out'}
                              </button>
                            </td>
                            <td className="py-3 px-4 text-xs text-[#56605a] whitespace-nowrap">
                              {formatRelativeTime(flower.updatedAt)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  aria-label={`Edit ${flower.name}`}
                                  onClick={() => openEditFlowerForm(flower)}
                                  className="p-1.5 text-[#56605a] hover:text-[#1a201d] rounded hover:bg-[#f2efea] cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${flower.name}`}
                                  onClick={() => handleDeleteFlower(flower)}
                                  className="p-1.5 text-[#56605a] hover:text-[#9f2d3c] rounded hover:bg-[#fdf2f3] cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {sellerTab === 'orders' && (
          <div className="space-y-4">
            {sellerOrders.length === 0 ? (
              <div className="bg-white border border-[#e4dfd6] rounded-lg p-12 text-center">
                <p className="font-display text-xl text-[#1a201d]">No orders received yet</p>
                <p className="text-sm text-[#56605a] mt-1">
                  Orders placed by consumers for {sellerProfile.shopName} will appear here live.
                </p>
              </div>
            ) : (
              sellerOrders.map((order) => (
                <article
                  key={order.orderId}
                  className="bg-white border border-[#e4dfd6] rounded-lg p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#e4dfd6]">
                    <div>
                      <p className="font-mono text-xs text-[#56605a]">
                        {order.orderId} · {formatRelativeTime(order.createdAt)}
                      </p>
                      <h3 className="text-base font-semibold text-[#1a201d] mt-0.5">
                        {order.buyerName} · {order.buyerPhone}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-lg font-semibold text-[#1a201d] tabular-nums">
                        {formatCurrency(order.totalAmount)}
                      </p>
                      <p className="text-xs font-medium text-[#1e3a2f]">
                        {ORDER_STATUS_LABELS[order.status]}
                      </p>
                    </div>
                  </div>
                  <div className="text-sm text-[#1a201d] space-y-1">
                    <p>{order.itemsSummary}</p>
                    <p className="text-xs text-[#56605a]">
                      {order.fulfillmentType === 'delivery'
                        ? `Delivery: ${order.deliveryAddress}`
                        : 'Stall pickup'}{' '}
                      · {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Pay at Stall'}
                    </p>
                    {order.notes && (
                      <p className="text-xs text-[#56605a]">Note: {order.notes}</p>
                    )}
                  </div>
                  {order.status !== 'completed' && order.status !== 'cancelled' && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatus(order, 'confirmed')}
                          className="px-4 py-1.5 text-xs font-medium bg-[#1e3a2f] text-white rounded-md cursor-pointer"
                        >
                          Confirm order
                        </button>
                      )}
                      {order.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatus(order, 'ready')}
                          className="px-4 py-1.5 text-xs font-medium bg-[#1e3a2f] text-white rounded-md cursor-pointer"
                        >
                          Mark ready
                        </button>
                      )}
                      {order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatus(order, 'completed')}
                          className="px-4 py-1.5 text-xs font-medium bg-[#1e3a2f] text-white rounded-md cursor-pointer"
                        >
                          Mark completed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(order, 'cancelled')}
                        className="px-4 py-1.5 text-xs font-medium border border-[#e4dfd6] text-[#9f2d3c] rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        )}

        {sellerTab === 'shop' && renderSellerShopForm(true)}

        {/* Add/Edit Flower Modal */}
        {showFlowerModal && (
          <div
            className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            onClick={() => setShowFlowerModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={flowerForm.editingId ? 'Edit Flower Listing' : 'Add Daily Flower'}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-[#e4dfd6] rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8"
            >
              <h2 className="font-display text-2xl font-semibold text-[#1a201d] mb-5">
                {flowerForm.editingId ? 'Edit Flower Lot' : 'Add Daily Flower Lot'}
              </h2>
              <form onSubmit={handleSaveFlower} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-[#56605a] mb-1">Flower Name *</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={flowerForm.name}
                      onChange={(e) => setFlowerForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g., Fresh Jasmine Garland"
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Variety / Grade</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={flowerForm.variety}
                      onChange={(e) => setFlowerForm((p) => ({ ...p, variety: e.target.value }))}
                      placeholder="e.g., Grade A, 20 stems"
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Category</label>
                    <select
                      value={flowerForm.category}
                      onChange={(e) =>
                        setFlowerForm((p) => ({ ...p, category: e.target.value as FlowerCategory }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md bg-white"
                    >
                      {(Object.keys(CATEGORY_LABELS) as FlowerCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Today&apos;s Price (₹) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100000}
                      value={flowerForm.pricePerUnit}
                      onChange={(e) =>
                        setFlowerForm((p) => ({ ...p, pricePerUnit: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-[#e4dfd6] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Unit</label>
                    <select
                      value={flowerForm.unit}
                      onChange={(e) =>
                        setFlowerForm((p) => ({ ...p, unit: e.target.value as FlowerUnit }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md bg-white"
                    >
                      {(Object.keys(UNIT_LABELS) as FlowerUnit[]).map((u) => (
                        <option key={u} value={u}>
                          {UNIT_LABELS[u]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Available Quantity *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100000}
                      value={flowerForm.availableQty}
                      onChange={(e) =>
                        setFlowerForm((p) => ({ ...p, availableQty: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-[#e4dfd6] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Harvest Date</label>
                    <input
                      type="date"
                      value={flowerForm.harvestDate}
                      onChange={(e) =>
                        setFlowerForm((p) => ({ ...p, harvestDate: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-[#e4dfd6] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Farm Origin</label>
                    <input
                      type="text"
                      maxLength={80}
                      value={flowerForm.origin}
                      onChange={(e) => setFlowerForm((p) => ({ ...p, origin: e.target.value }))}
                      placeholder="e.g., Hosur / Pune"
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#56605a] mb-1">Photo</label>
                    <select
                      value={flowerForm.imageKey}
                      onChange={(e) =>
                        setFlowerForm((p) => ({ ...p, imageKey: e.target.value as PhotoKey }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md bg-white"
                    >
                      {(Object.keys(PHOTO_KEY_LABELS) as PhotoKey[]).map((key) => (
                        <option key={key} value={key}>
                          {PHOTO_KEY_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-[#56605a] mb-1">Freshness Note</label>
                    <input
                      type="text"
                      maxLength={120}
                      value={flowerForm.freshnessNote}
                      onChange={(e) =>
                        setFlowerForm((p) => ({ ...p, freshnessNote: e.target.value }))
                      }
                      placeholder="Cut early morning, chilled transit"
                      className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs text-[#9f2d3c] bg-[#fdf2f3] border border-[#f5d0d4] rounded-md p-3">
                    {errorMsg}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowFlowerModal(false)}
                    className="px-4 py-2 text-sm border border-[#e4dfd6] rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Saving...' : flowerForm.editingId ? 'Save changes' : 'Publish flower'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>
    );
  }

  // CONSUMER ACCOUNT
  return (
    <section className="max-w-5xl mx-auto px-5 md:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e4dfd6]">
        <div>
          <p className="text-xs text-[#56605a]">Consumer Account · {userProfile.email}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#1a201d]">
            {userProfile.displayName}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setUpgradeMode(true)}
            className="px-4 py-2 text-xs font-medium border border-[#e4dfd6] bg-white text-[#1a201d] rounded-md hover:border-[#1e3a2f] cursor-pointer whitespace-nowrap"
          >
            Become a seller
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-xs text-[#56605a] hover:text-[#1a201d] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#f2efea] rounded-md w-fit">
        <button
          type="button"
          onClick={() => setConsumerTab('orders')}
          className={`px-4 py-2 text-xs font-medium rounded cursor-pointer transition-colors ${
            consumerTab === 'orders'
              ? 'bg-white text-[#1a201d] shadow-xs'
              : 'text-[#56605a] hover:text-[#1a201d]'
          }`}
        >
          My Orders ({buyerOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setConsumerTab('profile')}
          className={`px-4 py-2 text-xs font-medium rounded cursor-pointer transition-colors ${
            consumerTab === 'profile'
              ? 'bg-white text-[#1a201d] shadow-xs'
              : 'text-[#56605a] hover:text-[#1a201d]'
          }`}
        >
          Saved Profile
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs text-[#9f2d3c] bg-[#fdf2f3] border border-[#f5d0d4] rounded-md p-3">
          {errorMsg}
        </p>
      )}

      {consumerTab === 'orders' ? (
        <div className="space-y-4">
          {buyerOrders.length === 0 ? (
            <div className="bg-white border border-[#e4dfd6] rounded-lg p-12 text-center">
              <p className="font-display text-xl text-[#1a201d]">No orders placed yet</p>
              <p className="text-sm text-[#56605a] mt-1">
                When you order flowers from a seller, your receipts and live status appear here.
              </p>
            </div>
          ) : (
            buyerOrders.map((order) => (
              <article
                key={order.orderId}
                className="bg-white border border-[#e4dfd6] rounded-lg p-6 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#e4dfd6]">
                  <div>
                    <p className="font-mono text-xs text-[#56605a]">
                      {order.orderId} · {formatRelativeTime(order.createdAt)}
                    </p>
                    <h3 className="text-base font-semibold text-[#1a201d] mt-0.5">
                      {order.shopName}
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-semibold text-[#1a201d] tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </p>
                    <p className="text-xs font-medium text-[#1e3a2f]">
                      {ORDER_STATUS_LABELS[order.status]}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[#1a201d]">{order.itemsSummary}</p>
                <div className="flex items-center justify-between text-xs text-[#56605a]">
                  <span>
                    {order.fulfillmentType === 'delivery'
                      ? `Delivery to: ${order.deliveryAddress}`
                      : 'Stall pickup'}
                  </span>
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleOrderStatus(order, 'cancelled')}
                      className="text-[#9f2d3c] font-medium underline underline-offset-4 cursor-pointer"
                    >
                      Cancel order
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <form
          onSubmit={handleUpdateConsumerProfile}
          className="bg-white border border-[#e4dfd6] rounded-lg p-6 md:p-8 space-y-4 max-w-2xl"
        >
          <h2 className="font-display text-2xl font-semibold text-[#1a201d]">
            Saved Contact &amp; Delivery Details
          </h2>
          <div>
            <label className="block text-xs text-[#56605a] mb-1">Full Name</label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs text-[#56605a] mb-1">Phone Number</label>
            <input
              type="tel"
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs text-[#56605a] mb-1">Preferred Market Area</label>
            <input
              type="text"
              maxLength={80}
              value={preferredArea}
              onChange={(e) => setPreferredArea(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs text-[#56605a] mb-1">Default Delivery Address</label>
            <textarea
              rows={3}
              maxLength={240}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#e4dfd6] rounded-md"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 text-sm font-medium bg-[#1e3a2f] text-white rounded-md hover:bg-[#152b22] disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      )}
    </section>
  );
}
