import React from 'react';
import { ArrowLeft, Phone, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Product, StringOption, TierVariation } from '../../types';
import StringingAssistant from './StringingAssistant';
import { StockState, formatVnd, isStringingTier } from './helpers';

interface ProductPurchaseSectionProps {
  product: Product;
  totalDisplayPrice: number;
  hasPrice: boolean;
  displayOriginalPrice: number;
  hasDiscount: boolean;
  discountPercent: number;
  selectedTier1: string;
  selectedTier2: string;
  selectedColor: string;
  tension: number;
  stringOptions: StringOption[];
  hasStringingVariation: boolean;
  stringingVariation?: TierVariation;
  stringingTierIndex?: number;
  isDynamicStringingActive: boolean;
  activeStringValue: string;
  isOutOfStock: boolean;
  inStock?: boolean;
  stockUnknown: boolean;
  onSetSelectedTier1: (value: string) => void;
  onSetSelectedTier2: (value: string) => void;
  onSetSelectedColor: (value: string) => void;
  onSetTension: (value: number) => void;
  onAddToCart: () => void;
  getVariantStock: (tier1: string, tier2: string) => StockState;
}

export default function ProductPurchaseSection({
  product,
  totalDisplayPrice,
  hasPrice,
  displayOriginalPrice,
  hasDiscount,
  discountPercent,
  selectedTier1,
  selectedTier2,
  selectedColor,
  tension,
  stringOptions,
  hasStringingVariation,
  stringingVariation,
  stringingTierIndex,
  isDynamicStringingActive,
  activeStringValue,
  isOutOfStock,
  inStock,
  stockUnknown,
  onSetSelectedTier1,
  onSetSelectedTier2,
  onSetSelectedColor,
  onSetTension,
  onAddToCart,
  getVariantStock
}: ProductPurchaseSectionProps) {
  const navigate = useNavigate();

  return (
    // DEV-143: dưới md nút quay lại đứng cuối khối, không chiếm chỗ màn đầu.
    <div className="max-md:flex max-md:flex-col">
      <button
        data-testid="pdp-back"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-brand-primary font-medium mb-6 transition max-md:min-h-[44px] max-md:order-last max-md:mb-0 max-md:mt-3"
      >
        <ArrowLeft className="w-4 h-4" /> Quay lại danh mục sản phẩm
      </button>

      <div data-testid="pdp-purchase" className="space-y-6 max-md:space-y-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {product.brand && (
              <span className="text-[10px] bg-brand-primary text-white font-extrabold uppercase px-2 py-0.5 rounded-sm shadow-xs max-md:text-sm">
                {product.brand}
              </span>
            )}
            {inStock && (
              <span data-testid="pdp-in-stock" className="md:hidden bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold uppercase px-2 py-0.5 rounded-sm text-sm">
                Còn hàng
              </span>
            )}
            {product.badge && (
              <span className="text-[10px] bg-purple-600 text-white font-extrabold uppercase px-2 py-0.5 rounded-sm max-md:text-sm">
                {product.badge}
              </span>
            )}
            {product.characteristics && (
              <span className="text-[10px] bg-gray-900 text-yellow-400 font-extrabold uppercase px-2 py-0.5 rounded-sm border border-yellow-400 max-md:text-sm">
                {product.characteristics}
              </span>
            )}
          </div>

          <h1 className="font-display font-black text-xl max-md:text-lg md:text-3xl text-gray-900 tracking-tight leading-snug">
            {product.name}
          </h1>
        </div>

        <div className="bg-brand-light/50 p-4 max-md:px-3 max-md:py-2 rounded-xl border border-blue-100 flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold max-md:text-sm max-md:hidden">Giá bán hiện tại</p>
            <div className="flex items-end gap-2.5 mt-1">
              <span className="text-2xl md:text-3xl font-extrabold text-brand-primary font-display" data-testid="purchase-price">
                {hasPrice ? formatVnd(totalDisplayPrice) : 'Liên hệ để biết giá'}
              </span>
              {hasPrice && hasDiscount && (
                <span className="text-sm text-gray-400 line-through mb-1.5 font-medium">
                  {formatVnd(displayOriginalPrice)}
                </span>
              )}
            </div>
          </div>
          {hasPrice && hasDiscount && discountPercent > 0 && (
            <span className="bg-brand-primary text-white text-[11px] font-black px-3 py-1.5 rounded-full max-md:text-sm">
              TIẾT KIỆM {discountPercent}%
            </span>
          )}
        </div>

        {product.tier_variations && product.tier_variations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-md:gap-2">
            {product.tier_variations
              .filter((tier) => !isStringingTier(tier))
              .map((tier) => {
                const selectedValue = tier.tier_index === 1 ? selectedTier1 : selectedTier2;
                const setValue = tier.tier_index === 1 ? onSetSelectedTier1 : onSetSelectedTier2;
                const otherTierValue = tier.tier_index === 1 ? selectedTier2 : selectedTier1;

                return (
                  <div key={tier.tier_index} id={`tier-select-${tier.tier_index}`}>
                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5 max-md:text-sm">{tier.name}</label>
                    <div className="flex flex-wrap gap-2">
                      {tier.options.map((option) => {
                        // Tầng kia là tầng cước: gộp mọi cước (không khoá màu còn bản có cước).
                        const otherIsStringing = product.tier_variations?.some(
                          (tv) => tv.tier_index !== tier.tier_index && isStringingTier(tv)
                        );
                        const other = otherIsStringing ? '' : otherTierValue;
                        const stockForOption = tier.tier_index === 1
                          ? getVariantStock(option, other)
                          : getVariantStock(other, option);
                        const optionHet = stockForOption.kind === 'known' && stockForOption.stock <= 0;
                        const optionOutOfStock = optionHet || stockForOption.kind === 'none';

                        return (
                          <button
                            key={option}
                            data-stock={stockForOption.kind === 'known' ? stockForOption.stock : stockForOption.kind}
                            onClick={() => !optionOutOfStock && setValue(option)}
                            disabled={optionOutOfStock}
                            className={`relative text-xs px-3.5 py-2 rounded-lg border font-bold transition max-md:min-h-[44px] max-md:min-w-[44px] max-md:text-sm ${
                              optionOutOfStock
                                ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60 line-through'
                                : selectedValue === option
                                  ? 'bg-brand-primary border-brand-primary text-white shadow-md'
                                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            {option}
                            {optionHet && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8px] px-1 py-0.5 rounded-sm font-bold max-md:static max-md:inline-block max-md:ml-1.5 max-md:text-sm">
                                Hết
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-md:gap-2">
            {/* Không có tier_variations nghĩa là PIM không cung cấp danh sách
                lớp cân thật để chọn -- không bịa ra các lựa chọn lớp cân cố
                định, ẩn hẳn ô chọn trọng lượng khi thiếu dữ liệu thật. */}

            {product.colors && product.colors.length > 0 && (
              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5 max-md:text-sm">Phối màu / Phiên bản</label>
                <div className="flex gap-2 max-md:flex-wrap">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => onSetSelectedColor(color)}
                      className={`text-xs px-3.5 py-2 rounded-lg border font-bold transition max-md:min-h-[44px] max-md:min-w-[44px] max-md:text-sm ${
                        selectedColor === color
                          ? 'bg-brand-primary border-brand-primary text-white shadow-md'
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <StringingAssistant
          product={product}
          hasStringingVariation={hasStringingVariation}
          stringingVariation={stringingVariation}
          stringingTierIndex={stringingTierIndex}
          isDynamicStringingActive={isDynamicStringingActive}
          activeStringValue={activeStringValue}
          selectedTier1={selectedTier1}
          selectedTier2={selectedTier2}
          stringOptions={stringOptions}
          tension={tension}
          onSetSelectedTier1={onSetSelectedTier1}
          onSetSelectedTier2={onSetSelectedTier2}
          onSetTension={onSetTension}
        />

        {isOutOfStock && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
            <span className="text-red-600 font-semibold text-sm">
              Sản phẩm này tạm hết hàng
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <button
            onClick={onAddToCart}
            disabled={isOutOfStock || stockUnknown || !hasPrice}
            className={`flex-1 rounded-sm px-6 py-3 uppercase tracking-wider text-xs flex items-center justify-center gap-2 shadow-sm transition max-md:min-h-[44px] max-md:text-sm ${
              isOutOfStock || stockUnknown || !hasPrice
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'btn-primary'
            }`}
          >
            <ShoppingCart className="w-4.5 h-4.5" />
            {isOutOfStock ? 'Hết hàng' : stockUnknown ? 'Chưa rõ tồn kho' : 'Thêm vào giỏ hàng'}
          </button>

          <button
            onClick={() => navigate('/stores')}
            className="btn-outline rounded-sm py-3.5 px-6 text-xs uppercase tracking-wider flex items-center justify-center gap-2 max-md:min-h-[44px] max-md:text-sm"
          >
            <Phone className="w-4.5 h-4.5" /> Trải nghiệm tại cửa hàng
          </button>
        </div>
      </div>
    </div>
  );
}
