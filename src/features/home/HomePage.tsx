import { MouseEvent, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { popupService } from '@topvnsport/ui-kit';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import ProductCard from '../../components/ProductCard';
import { NO_IMAGE_URL } from '../../services/sport-api/constants';
import { HOME_SEO } from '../../config/seo';
import { hasO2OStringing } from '../../utils/badmintonReadiness';
import { getCategoriesSortedByCount, getCategoryLabel, getProductCategoryCounts } from '../../utils/categories';
import { SORT_OPTIONS, SortMode, sortProducts } from '../../utils/productSort';
import { IMAGE_PLACES, productImgProps } from '../../utils/productImage';

// Cards of the featured grid that are on the first screen: the first row of the 2-column phone layout. The grid is
// below the fold from 768 px up. Decided from the layout, not measured at run time.
const FIRST_SCREEN_CARDS = 2;
import { fetchAppData } from '../appData/appDataSlice';
import { addCartItemAndOpen, buildDefaultCartItem, setQuickViewProduct } from '../cart/cartSlice';
import HeroBanner from './HeroBanner';
import HomeLoadState from './HomeLoadState';
import SaleSection from './SaleSection';

const ALL = 'ALL';
const O2O = 'O2O';
const ACTIVE_CHIP = 'bg-ink-primary text-white max-md:shadow-md md:[box-shadow:0_2px_8px_rgba(0,0,0,0.18)] max-md:border max-md:border-ink-primary';
const SECTION_SUB = 'text-[15px] font-medium text-ink-secondary mt-2';

export default function HomePage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const products = useAppSelector(state => state.appData.products ?? []);
  const categories = useAppSelector(state => state.appData.categories ?? []);
  const productsError = useAppSelector(state => state.appData.productsError);
  // STOR-141: tồn không tải được -> không biết còn hàng; kệ "Tất cả" không lọc theo tồn (không giả Hết hàng).
  // STOR-154: stockError=false nhưng không SP nào có tồn đã biết (mọi stock undefined) cũng là tồn chưa rõ, xử lý y như STOR-141.
  const stockError = useAppSelector(state => state.appData.stockError);
  const stockUnknown = stockError || !products.some(p => p.stock !== undefined);
  const inStockOrUnknown = (p: { stock?: number }) => stockUnknown || (p.stock ?? 0) > 0;

  const inStockFirst = sortProducts(products, 'in-stock-first');
  const allInStock = inStockFirst.filter(inStockOrUnknown);
  // Published = hiển thị: chip/ô ngành gồm mọi ngành có SP (kể cả chỉ có SP hết hàng) và đếm mọi SP của ngành;
  // riêng chip "Tất cả" đếm hàng còn hàng để khớp kệ "Tất cả".
  const categoryCounts = getProductCategoryCounts(products);
  const sortedCategories = getCategoriesSortedByCount(categories, products);
  // Thương hiệu gộp không phân biệt hoa thường; nhãn là chuỗi gốc gặp đầu tiên.
  const brands = new Map<string, string>();
  for (const p of allInStock) {
    const raw = p.brand?.trim();
    if (raw && !brands.has(raw.toLowerCase())) brands.set(raw.toLowerCase(), raw);
  }
  // Ảnh lỗi tải theo URL: ô ngành thử ảnh của SP kế tiếp trong ngành (còn hàng trước).
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set());
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL);
  const [quickFilter, setQuickFilter] = useState<string>(ALL);
  const [sortMode, setSortMode] = useState<SortMode>('in-stock-first');
  const shelfRef = useRef<HTMLElement>(null);

  // STOR-106: bấm chip ngành vừa lọc kệ vừa cuộn kệ vào tầm nhìn; người dùng giảm chuyển động thì nhảy thẳng (auto).
  // Kệ luôn render khi có chip; ?. chỉ là chốt chặn để bấm chip không bao giờ ném lỗi.
  // scroll-mt trên kệ = chiều cao header sticky + ~12px, đo bằng scripts/stor106-walk: 79px mobile, 289px (270px quanh 946-948px) từ 768 đến 948px, 239px từ 949px; header đổi cao theo dòng chữ xuống hàng.
  const pickCategory = (code: string) => {
    setSelectedCategory(code);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    shelfRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  // STOR-056: chỉ lọc theo dữ liệu VOMA thật (ngành, thương hiệu, tầng cước); lối đánh không có nguồn nên không lọc.
  // Kệ "Tất cả" chỉ gồm SP còn hàng (STOR-025); kệ một ngành liệt kê mọi SP của ngành, hết hàng mang nhãn Hết hàng.
  const matched = sortProducts(products, sortMode)
    .filter(p => selectedCategory !== ALL || inStockOrUnknown(p))
    .filter(p => selectedCategory === ALL || p.categoryCode === selectedCategory)
    .filter(p =>
      quickFilter === ALL ? true : quickFilter === O2O ? hasO2OStringing(p) : `brand:${p.brand?.trim().toLowerCase()}` === quickFilter
    );
  const shown = matched.slice(0, 8);

  const handleAddToCart = (product: (typeof products)[number], e?: MouseEvent) => {
    if (e) e.stopPropagation();
    const item = buildDefaultCartItem(product);
    if (!item) {
      // Không có đúng một SKU bán được -- ProductCard/QuickViewModal đã tự
      // chặn và dẫn khách sang trang chi tiết trước khi gọi tới đây, nhánh
      // này chỉ còn là chốt chặn phòng thủ, dùng đúng câu đã chốt chung.
      void popupService.alert('Phân loại này hiện không có sẵn. Vui lòng chọn phân loại khác.');
      return;
    }
    dispatch(addCartItemAndOpen(item));
  };

  // Products on screen (server-inlined or cached) stay when a refresh fails; App's banner reports the error.
  if (products.length === 0) return <HomeLoadState error={productsError} onRetry={() => dispatch(fetchAppData())} />;

  return (
    <div className="space-y-12 max-md:flex max-md:flex-col max-md:[&>*]:w-full max-md:[&>*]:min-w-0 animate-in fade-in duration-300">
      {sortedCategories.length > 0 && (
        <section data-testid="badminton-hub-header" className="max-w-[1280px] mx-auto px-4 md:px-[24px] pt-2 max-md:mb-0">
          <div className="title-box text-center mb-4">
            <p data-testid="hub-eyebrow-mobile" className="md:hidden font-mono text-[14px] font-bold tracking-[0.12em] uppercase text-brand-primary mb-1.5">
              SPECIALTY STORE
            </p>
            <p data-testid="hub-eyebrow" className="hidden md:block font-mono text-xs font-bold tracking-[0.14em] uppercase text-brand-primary mb-1.5">
              TOPVNSPORT OFFICIAL SPECIALTY HUB
            </p>
            <p className="font-display font-black text-2xl md:text-4xl tracking-tight text-ink-primary uppercase">
              BADMINTON
            </p>
            {/* Same H1 as the server render (api/page.ts): what the page is about, for search engines and readers. */}
            <h1 className="mt-1.5 text-sm md:text-base font-semibold text-gray-600">{HOME_SEO.h1}</h1>
          </div>
          {/* STOR-056: chip lọc kệ ngay trên trang (không rời /), "Tất cả" đứng đầu. */}
          <div
            data-testid="cate-select-bar"
            role="tablist"
            aria-label="Danh mục"
            className="cate_select mx-auto w-full md:w-fit max-w-full md:max-w-[1160px] md:bg-pill-bg border-b border-[#e4e4e7] md:border md:border-line-tag md:rounded-[999px] px-0 pt-1 pb-3 md:p-[6px] flex flex-nowrap overflow-x-auto justify-start md:flex-wrap md:overflow-visible md:justify-center items-center gap-2 md:gap-[4px]"
          >
            {[{ code: ALL, id: ALL, label: 'Tất cả', count: allInStock.length }, ...sortedCategories.map(cat => ({ code: cat.code, id: cat.id, label: getCategoryLabel(cat, categories), count: categoryCounts[cat.code] || 0 }))].map(chip => {
              const active = selectedCategory === chip.code;
              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  key={chip.id}
                  data-testid={`cate-pill-${chip.code}`}
                  onClick={() => pickCategory(chip.code)}
                  className={`min-h-11 max-md:min-h-[44px] md:min-h-[44px] max-md:rounded-full md:rounded-[999px] px-3 max-md:px-[14px] md:px-[18px] py-1.5 max-md:py-[8px] md:py-[8px] text-[14px] md:text-[14.5px] font-bold whitespace-nowrap transition flex items-center gap-1.5 md:gap-[7px] max-md:!font-sans md:font-sans! ${active ? ACTIVE_CHIP : 'max-md:border max-md:border-line-tag max-md:bg-[#f4f4f5] bg-transparent text-ink-primary hover:bg-white/75 hover:text-brand-primary'}`}
                >
                  <span>{chip.label}</span>
                  <span className="max-md:font-sans md:font-mono md:text-[11.5px] tabular-nums md:opacity-[0.88]">({chip.count})</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* DEV-143: dưới md banner đứng sau kệ sản phẩm để màn đầu thấy tên + giá. */}
      <div className="max-md:order-1">
        <HeroBanner />
      </div>

      {(allInStock.length > 0 || sortedCategories.length > 0) && (
        <section ref={shelfRef} data-testid="instock-shelf" className="scroll-mt-[88px] md:max-[949px]:scroll-mt-[300px] min-[949px]:scroll-mt-[252px] max-w-[1280px] mx-auto px-4 md:px-[24px]">
          {stockUnknown && <p role="status" data-testid="shelf-stock-error" className="text-center text-sm font-medium text-red-700 pt-5">Chưa tải được tình trạng hàng.</p>}
          <h2 className={`text-center font-display font-black text-2xl max-md:text-[20px] max-md:leading-[30px] md:text-3xl text-ink-primary tracking-wide uppercase pt-5 md:pb-6 max-md:pt-[22px] ${allInStock.some(hasO2OStringing) ? '' : 'max-md:pb-[14px]'}`}>SẢN PHẨM NỔI BẬT</h2>
          {allInStock.some(hasO2OStringing) && (
            <p data-testid="featured-subtitle-mobile" className="md:hidden text-center text-[14px] font-semibold text-ink-secondary mt-0.5 pb-6 max-md:mt-[2px] max-md:pb-[14px]">
              Chạm vào thẻ sản phẩm để chọn loại cước &amp; số kg
            </p>
          )}

          <div className="hidden md:flex flex-col items-start gap-3 bg-brand-light border border-line-tag rounded-[10px] px-4 py-3 mb-7">
            <div data-testid="quick-filter-bar" className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11.5px] font-bold uppercase text-ink-secondary mr-1">Lọc nhanh:</span>
              {[
                { key: ALL, label: 'Tất cả' },
                ...[...brands].map(([key, label]) => ({ key: `brand:${key}`, label })),
                ...(allInStock.some(hasO2OStringing) ? [{ key: O2O, label: 'Có đan cước O2O' }] : []),
              ].map(chip => (
                <button
                  type="button"
                  key={chip.key}
                  data-testid={`quick-chip-${chip.key}`}
                  aria-pressed={quickFilter === chip.key}
                  onClick={() => setQuickFilter(chip.key)}
                  className={`rounded-md border px-3 py-1.5 text-[12.5px] font-bold transition ${quickFilter === chip.key ? 'bg-brand-primary border-brand-primary text-white' : 'bg-white border-line-tag text-ink-primary hover:border-ink-primary'}`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <div data-testid="shelf-count-sort" className="flex flex-wrap items-center gap-3">
              <span data-testid="result-counter" className="font-mono text-xs font-bold text-ink-secondary tabular-nums">
                Hiển thị {shown.length} / {matched.length} sản phẩm
              </span>
              <select
                data-testid="sort-select"
                aria-label="Sắp xếp sản phẩm"
                value={sortMode}
                onChange={e => setSortMode(e.target.value as SortMode)}
                className="bg-white border-[1.5px] border-ink-primary text-ink-primary text-[13px] font-bold px-3 py-1.5 rounded-md cursor-pointer"
              >
                {SORT_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {shown.length === 0 && <p role="status" className="text-center text-sm font-medium text-ink-muted py-8">Không có sản phẩm còn hàng phù hợp bộ lọc.</p>}
          <div data-testid="featured-grid" className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-[16px] md:gap-6">
            {shown.map((p, i) => (
              <ProductCard
                key={p.id}
                product={p}
                priority={i < FIRST_SCREEN_CARDS}
                onQuickView={prod => dispatch(setQuickViewProduct(prod))}
                onAddToCart={(prod, e) => handleAddToCart(prod, e)}
              />
            ))}
          </div>
        </section>
      )}

      <SaleSection
        products={products}
        onQuickView={prod => dispatch(setQuickViewProduct(prod))}
        onAddToCart={(prod, e) => handleAddToCart(prod, e)}
      />

      {sortedCategories.length > 0 && (
        <section data-testid="category-tiles" className="max-md:order-2 max-w-[1280px] mx-auto px-4 md:px-[24px]">
          <h2 className="text-center font-display font-black text-2xl max-md:text-[20px] max-md:leading-[30px] md:text-3xl text-ink-primary tracking-wide uppercase pt-5 max-md:pb-[12px]">Danh mục cầu lông</h2>
          <p data-testid="category-subtitle" className={`hidden md:block text-center ${SECTION_SUB} pb-6`}>Đi thẳng vào từng nhóm trang thiết bị cầu lông chuyên dụng</p>

          <div data-testid="category-tile-grid" className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-[18px] lg:gap-x-6 lg:gap-y-7">
            {sortedCategories
              .slice(0, 8)
              .map(cat => {
                const inCat = inStockFirst.filter(p => p.categoryCode === cat.code);
                // Ảnh ngành = ảnh bìa thật của một sản phẩm trong ngành, ưu tiên SP còn hàng (VOMA không có ảnh ngành).
                const image = inCat.find(p => p.image && p.image !== NO_IMAGE_URL && !brokenImages.has(p.image))?.image;
                // Phụ đề = thương hiệu thật của SP trong ngành (còn hàng trước), gộp không phân biệt hoa thường (nhãn gốc đầu tiên).
                const subBrands = new Map<string, string>();
                for (const p of inCat) {
                  const raw = p.brand?.trim();
                  if (raw && !subBrands.has(raw.toLowerCase())) subBrands.set(raw.toLowerCase(), raw);
                }
                return { cat, label: getCategoryLabel(cat, categories), image, sub: [...subBrands.values()].join(' · ') };
              })
              // STOR-099: ô có ảnh đứng trước ô không ảnh; sort ổn định giữ thứ tự gốc trong mỗi nhóm.
              .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)))
              .map(({ cat, label, image, sub }) => {
              return (
                <button
                  type="button"
                  key={cat.id}
                  data-testid={`cat-tile-${cat.code}`}
                  onClick={() => navigate(`/catalog?category=${encodeURIComponent(cat.code)}`)}
                  aria-label={`Mở danh mục ${label}`}
                  className="group flex flex-col bg-white max-md:bg-transparent border max-md:border-0 border-line-tag text-left transition hover:border-ink-primary hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
                >
                  {image && (
                    <div className="w-full aspect-square md:aspect-[4/3] overflow-hidden bg-brand-light max-md:border max-md:border-line-strong md:border-b md:border-line-tag">
                      <img {...productImgProps(image, IMAGE_PLACES.categoryTile)} alt={label} loading="lazy" decoding="async" onError={() => setBrokenImages(b => new Set(b).add(image))} className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105" />
                    </div>
                  )}
                  <div className="px-3 py-3.5 max-md:px-0 max-md:py-[6px] text-center">
                    <h3 className="text-sm max-md:text-[14px] md:text-[15.5px] font-extrabold text-ink-primary line-clamp-2 group-hover:text-brand-primary transition max-md:!font-sans">{label}</h3>
                    {sub && <p data-testid="cat-tile-sub" className="hidden md:block text-[12px] font-semibold text-ink-secondary mt-[3px]">{sub}</p>}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-center pt-5 pb-9">
            <button
              type="button"
              data-testid="view-all-catalog"
              onClick={() => navigate('/catalog')}
              className="inline-flex items-center justify-center w-full md:w-[420px] md:max-w-[90%] h-[54px] bg-black text-white border-2 border-black rounded-[5px] font-display text-[15.5px] font-extrabold tracking-wider uppercase transition hover:bg-brand-primary hover:border-brand-primary"
            >
              XEM TẤT CẢ SẢN PHẨM CẦU LÔNG
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
