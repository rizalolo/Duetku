import type { ComponentType } from 'react'
import {
  Tag, CircleHelp, Sparkles, Sparkle, CirclePlus, Pin, Star, Utensils, Soup, Sandwich, Pizza, Drumstick,
  ChefHat, Salad, Coffee, CupSoda, CakeSlice, Beer, EggFried, ShoppingBag, Shirt, Footprints, Handbag,
  ShoppingCart, Gift, Package, BusFront, Car, Bike, Gauge, Fuel, CarTaxiFront, TrainFront, Plane,
  SquareParking, House, Lightbulb, Wifi, Smartphone, Wrench, Brush, WashingMachine, Armchair, Trash2, Pill,
  Hospital, Stethoscope, Smile, PersonStanding, Activity, Syringe, BookOpen, GraduationCap, Pencil, School,
  Laptop, Gamepad2, Clapperboard, Music, Mic, Trophy, Palette, PartyPopper, Tv, Briefcase, HandCoins, Coins,
  Banknote, BanknoteArrowUp, Landmark, TrendingUp, Receipt, CreditCard, Wallet, PiggyBank, Users, Dog, Cat,
  Baby, Heart, HeartHandshake, Cake, Luggage, Hammer, Mailbox, Bookmark,
  type LucideProps,
} from 'lucide-react'

type IconCmp = ComponentType<LucideProps>

/**
 * Data kategori/dompet tetap menyimpan emoji (tidak ada migrasi data).
 * Tampilan saja yang dipetakan ke ikon garis.
 */
const MAP: Record<string, IconCmp> = {
  '🏷': Tag, '❔': CircleHelp, '✨': Sparkles, '➕': CirclePlus, '📌': Pin, '⭐': Star,
  '🍚': Utensils, '🍜': Soup, '🍔': Sandwich, '🍕': Pizza, '🍗': Drumstick, '🍱': ChefHat, '☕': Coffee,
  '🧋': CupSoda, '🍰': CakeSlice, '🍺': Beer, '🥗': Salad, '🍳': EggFried,
  '🛍': ShoppingBag, '👕': Shirt, '👟': Footprints, '👜': Handbag, '💄': Sparkle, '🛒': ShoppingCart, '🎁': Gift, '📦': Package,
  '🚌': BusFront, '🚗': Car, '🏍': Gauge, '⛽': Fuel, '🚕': CarTaxiFront, '🚆': TrainFront, '✈': Plane, '🅿': SquareParking, '🚲': Bike,
  '🏠': House, '💡': Lightbulb, '📶': Wifi, '📱': Smartphone, '🔧': Wrench, '🧹': Brush, '🧺': WashingMachine, '🪑': Armchair, '🗑': Trash2,
  '💊': Pill, '🏥': Hospital, '🩺': Stethoscope, '🦷': Smile, '🧘': PersonStanding, '🏃': Activity, '💉': Syringe,
  '📚': BookOpen, '🎓': GraduationCap, '✏': Pencil, '🏫': School, '💻': Laptop,
  '🎮': Gamepad2, '🎬': Clapperboard, '🎵': Music, '🎤': Mic, '⚽': Trophy, '🎨': Palette, '🎉': PartyPopper, '📺': Tv,
  '💼': Briefcase, '💰': Coins, '💸': BanknoteArrowUp, '🏦': Landmark, '📈': TrendingUp, '🧾': Receipt, '💳': CreditCard,
  '💵': Banknote, '👛': Wallet, '🐷': PiggyBank,
  '👨‍👩‍👧': Users, '🐶': Dog, '🐱': Cat, '👶': Baby, '❤': Heart,
  '🙏': HeartHandshake, '🎂': Cake, '🧳': Luggage, '🛠': Hammer, '📮': Mailbox, '🔖': Bookmark,
}
// referensi agar HandCoins tidak dianggap tak terpakai bila nanti dipakai di pemetaan
void HandCoins

export function resolveIcon(emoji: string): IconCmp {
  const key = emoji.replace(/\uFE0F/g, '')
  return MAP[key] ?? Tag
}

/** Hanya glyph garis (tanpa chip) */
export function IconGlyph({ icon, className = 'w-5 h-5' }: { icon: string; className?: string }) {
  const Cmp = resolveIcon(icon)
  return <Cmp className={className} strokeWidth={1.9} aria-hidden />
}

const SIZES = {
  sm: { box: 'w-8 h-8 rounded-[10px]', icon: 'w-4 h-4' },
  md: { box: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5' },
  lg: { box: 'w-11 h-11 rounded-2xl', icon: 'w-[22px] h-[22px]' },
}

/** Ikon garis di dalam chip biru — gaya utama di seluruh app */
export function ChipIcon({
  icon,
  size = 'md',
  className = '',
}: {
  icon: string
  size?: keyof typeof SIZES
  className?: string
}) {
  const s = SIZES[size]
  return (
    <span className={`inline-flex items-center justify-center shrink-0 bg-brand-soft text-brand ${s.box} ${className}`}>
      <IconGlyph icon={icon} className={s.icon} />
    </span>
  )
}
