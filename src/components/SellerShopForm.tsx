import { useEffect, useState } from 'react';
import {
  clampNum,
  cleanStr,
  EMAIL_PATTERN,
  PHOTO_KEY_LABELS,
  type PhotoKey,
  type SellerProfile,
} from '../types';

export interface SellerFormPayload {
  shopName: string;
  ownerName: string;
  marketArea: string;
  city: string;
  stallAddress: string;
  businessPhone: string;
  businessEmail: string;
  operatingHours: string;
  specialties: string[];
  deliveryAvailable: boolean;
  deliveryRadiusKm: number;
  acceptsWholesale: boolean;
  minimumOrderAmount: number;
  bio: string;
  photoKey: PhotoKey;
  isOpenToday: boolean;
}

interface SellerShopFormProps {
  isEdit: boolean;
  initialSeller: SellerProfile | null;
  defaultOwnerName: string;
  defaultEmail: string;
  busy: boolean;
  onCancel?: () => void;
  onSubmit: (payload: SellerFormPayload) => Promise<void>;
}

export function SellerShopForm({
  isEdit,
  initialSeller,
  defaultOwnerName,
  defaultEmail,
  busy,
  onCancel,
  onSubmit,
}: SellerShopFormProps) {
  const [shopName, setShopName] = useState(initialSeller?.shopName || '');
  const [ownerName, setOwnerName] = useState(initialSeller?.ownerName || defaultOwnerName);
  const [marketArea, setMarketArea] = useState(initialSeller?.marketArea || '');
  const [city, setCity] = useState(initialSeller?.city || '');
  const [stallAddress, setStallAddress] = useState(initialSeller?.stallAddress || '');
  const [businessPhone, setBusinessPhone] = useState(initialSeller?.businessPhone || '');
  const [businessEmail, setBusinessEmail] = useState(initialSeller?.businessEmail || defaultEmail);
  const [operatingHours, setOperatingHours] = useState(
    initialSeller?.operatingHours || '5:30 AM – 8:00 PM'
  );
  const [specialtiesText, setSpecialtiesText] = useState(
    initialSeller?.specialties?.join(', ') || 'Roses, Marigolds, Garlands'
  );
  const [deliveryAvailable, setDeliveryAvailable] = useState(
    initialSeller?.deliveryAvailable ?? true
  );
  const [deliveryRadiusKm, setDeliveryRadiusKm] = useState(
    String(initialSeller?.deliveryRadiusKm ?? 10)
  );
  const [acceptsWholesale, setAcceptsWholesale] = useState(
    initialSeller?.acceptsWholesale ?? true
  );
  const [minimumOrderAmount, setMinimumOrderAmount] = useState(
    String(initialSeller?.minimumOrderAmount ?? 200)
  );
  const [bio, setBio] = useState(initialSeller?.bio || '');
  const [photoKey, setPhotoKey] = useState<PhotoKey>(initialSeller?.photoKey || 'studio');
  const [isOpenToday, setIsOpenToday] = useState(initialSeller?.isOpenToday ?? true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialSeller) {
      setShopName(initialSeller.shopName);
      setOwnerName(initialSeller.ownerName);
      setMarketArea(initialSeller.marketArea);
      setCity(initialSeller.city);
      setStallAddress(initialSeller.stallAddress);
      setBusinessPhone(initialSeller.businessPhone);
      setBusinessEmail(initialSeller.businessEmail);
      setOperatingHours(initialSeller.operatingHours);
      setSpecialtiesText(initialSeller.specialties.join(', '));
      setDeliveryAvailable(initialSeller.deliveryAvailable);
      setDeliveryRadiusKm(String(initialSeller.deliveryRadiusKm));
      setAcceptsWholesale(initialSeller.acceptsWholesale);
      setMinimumOrderAmount(String(initialSeller.minimumOrderAmount));
      setBio(initialSeller.bio);
      setPhotoKey(initialSeller.photoKey);
      setIsOpenToday(initialSeller.isOpenToday);
    }
  }, [initialSeller]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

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

    if (cleanedShop.length < 2) return setErrorMsg('Enter a shop name (at least 2 characters).');
    if (cleanedOwner.length < 2) return setErrorMsg('Enter the owner name.');
    if (cleanedMarket.length < 2) return setErrorMsg('Enter your market area or neighborhood.');
    if (cleanedCity.length < 2) return setErrorMsg('Enter your city.');
    if (cleanedAddress.length < 4) return setErrorMsg('Enter your full stall or shop address.');
    if (cleanedPhone.length < 6) return setErrorMsg('Enter a valid business phone number.');
    if (cleanedEmail && !EMAIL_PATTERN.test(cleanedEmail)) {
      return setErrorMsg('Enter a valid business email address or leave it blank.');
    }

    await onSubmit({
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
      deliveryRadiusKm: deliveryAvailable ? clampNum(Number(deliveryRadiusKm), 0, 100) : 0,
      acceptsWholesale,
      minimumOrderAmount: clampNum(Number(minimumOrderAmount), 0, 100000),
      bio: cleanedBio,
      photoKey,
      isOpenToday,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 bg-white border border-[#e5ddd0] rounded-2xl p-6 md:p-8 shadow-xs"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#171d1a]">
          {isEdit ? 'Edit Shop Details' : 'Register Your Flower Shop'}
        </h2>
        <p className="text-sm text-[#56615b] mt-1">
          Published publicly in the PetalKart Seller Directory so buyers can find, call, and order
          directly from your stall.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Shop / Stall Name *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="e.g., Lakshmi Fresh Blooms"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Owner / Florist Name *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="Full name"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Market Area *</label>
          <input
            type="text"
            required
            maxLength={60}
            value={marketArea}
            onChange={(e) => setMarketArea(e.target.value)}
            placeholder="e.g., KR Market East Wing"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">City *</label>
          <input
            type="text"
            required
            maxLength={60}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., Bengaluru"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#56615b] mb-1">Full Stall Address *</label>
          <input
            type="text"
            required
            maxLength={200}
            value={stallAddress}
            onChange={(e) => setStallAddress(e.target.value)}
            placeholder="Stall number, lane, street, landmark, postal code"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Business Phone *</label>
          <input
            type="tel"
            required
            maxLength={24}
            value={businessPhone}
            onChange={(e) => setBusinessPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Business Email</label>
          <input
            type="email"
            maxLength={120}
            value={businessEmail}
            onChange={(e) => setBusinessEmail(e.target.value)}
            placeholder="shop@example.com"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Operating Hours *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={operatingHours}
            onChange={(e) => setOperatingHours(e.target.value)}
            placeholder="5:30 AM – 8:00 PM"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Storefront Photo</label>
          <select
            value={photoKey}
            onChange={(e) => setPhotoKey(e.target.value as PhotoKey)}
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl bg-white focus:outline-none focus:border-[#173228]"
          >
            {(Object.keys(PHOTO_KEY_LABELS) as PhotoKey[]).map((key) => (
              <option key={key} value={key}>
                {PHOTO_KEY_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#56615b] mb-1">
            Specialties (comma-separated, up to 8)
          </label>
          <input
            type="text"
            maxLength={240}
            value={specialtiesText}
            onChange={(e) => setSpecialtiesText(e.target.value)}
            placeholder="Roses, Marigolds, Wedding Garlands, Jasmine"
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Minimum Order (₹)</label>
          <input
            type="number"
            min={0}
            max={100000}
            value={minimumOrderAmount}
            onChange={(e) => setMinimumOrderAmount(e.target.value)}
            className="w-full px-3.5 py-2 text-sm font-mono border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#56615b] mb-1">Delivery Radius (km)</label>
          <input
            type="number"
            min={0}
            max={100}
            disabled={!deliveryAvailable}
            value={deliveryRadiusKm}
            onChange={(e) => setDeliveryRadiusKm(e.target.value)}
            className="w-full px-3.5 py-2 text-sm font-mono border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228] disabled:bg-[#f2ece2]"
          />
        </div>
        <div className="md:col-span-2 flex flex-wrap gap-6 pt-1 text-sm text-[#171d1a]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={deliveryAvailable}
              onChange={(e) => setDeliveryAvailable(e.target.checked)}
              className="h-4 w-4 accent-[#173228]"
            />
            Local delivery available
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsWholesale}
              onChange={(e) => setAcceptsWholesale(e.target.checked)}
              className="h-4 w-4 accent-[#173228]"
            />
            Accepts wholesale &amp; event orders
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isOpenToday}
              onChange={(e) => setIsOpenToday(e.target.checked)}
              className="h-4 w-4 accent-[#173228]"
            />
            Open today
          </label>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#56615b] mb-1">About Your Shop</label>
          <textarea
            rows={3}
            maxLength={400}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your farms, morning cut times, or garland specialties..."
            className="w-full px-3.5 py-2 text-sm border border-[#e5ddd0] rounded-xl focus:outline-none focus:border-[#173228]"
          />
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs text-[#b63d4f] bg-[#fceef0] border border-[#f5d0d4] rounded-xl p-3">
          {errorMsg}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm border border-[#e5ddd0] rounded-full cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="px-6 py-2.5 text-sm font-semibold bg-[#173228] text-white rounded-full hover:bg-[#0f241c] disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Saving...' : isEdit ? 'Save shop profile' : 'Publish shop profile'}
        </button>
      </div>
    </form>
  );
}
