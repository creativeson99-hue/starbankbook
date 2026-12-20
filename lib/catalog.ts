// 화면과 서버가 함께 쓰는 고정 목록: 장소, 상품 아이콘, 새 가족용 예시.

export const PLACES = [
  { key: "school", label: "학교", icon: "🏫" },
  { key: "academy", label: "학원", icon: "📝" },
  { key: "home", label: "집", icon: "🏠" },
] as const;
export type PlaceKey = (typeof PLACES)[number]["key"];
export const placeOf = (key: string) => PLACES.find((p) => p.key === key) ?? PLACES[0];

export const PRODUCT_ICONS = [
  { key: "pencil", emoji: "✏️", label: "연필" },
  { key: "book", emoji: "📚", label: "책" },
  { key: "art", emoji: "🎨", label: "미술용품" },
  { key: "sticker", emoji: "⭐", label: "스티커" },
  { key: "toy", emoji: "🧸", label: "인형" },
  { key: "blocks", emoji: "🧱", label: "블록" },
  { key: "car", emoji: "🚗", label: "자동차" },
  { key: "ball", emoji: "⚽", label: "공" },
  { key: "game", emoji: "🎮", label: "게임" },
  { key: "tv", emoji: "📺", label: "영상 시간" },
  { key: "icecream", emoji: "🍦", label: "아이스크림" },
  { key: "candy", emoji: "🍬", label: "간식" },
  { key: "pizza", emoji: "🍕", label: "외식" },
  { key: "cake", emoji: "🍰", label: "케이크" },
  { key: "ticket", emoji: "🎟️", label: "나들이" },
  { key: "park", emoji: "🎡", label: "놀이공원" },
  { key: "movie", emoji: "🎬", label: "영화" },
  { key: "hug", emoji: "🤗", label: "같이 놀기" },
  { key: "moon", emoji: "🌙", label: "늦게 자기" },
  { key: "gift", emoji: "🎁", label: "선물" },
] as const;
export type IconKey = (typeof PRODUCT_ICONS)[number]["key"];
export const iconOf = (key: string) => (PRODUCT_ICONS.find((i) => i.key === key) ?? PRODUCT_ICONS.at(-1)!).emoji;

export const STARTER_RULES: { title: string; place: PlaceKey; stars: number }[] = [
  { title: "영어 단어 쪽지시험 100점", place: "academy", stars: 30 },
  { title: "받아쓰기 100점", place: "school", stars: 20 },
  { title: "수학 단원평가 100점", place: "school", stars: 30 },
  { title: "숙제 스스로 끝내기", place: "home", stars: 5 },
  { title: "책 한 권 다 읽기", place: "home", stars: 10 },
];

export const STARTER_PRODUCTS: { name: string; price: number; icon: IconKey; stock: number | null }[] = [
  { name: "연필 세트", price: 30, icon: "pencil", stock: null },
  { name: "아이스크림", price: 20, icon: "icecream", stock: null },
  { name: "엄마·아빠와 보드게임 30분", price: 40, icon: "hug", stock: null },
  { name: "주말 영상 30분 더", price: 50, icon: "tv", stock: null },
  { name: "원하는 책 한 권", price: 100, icon: "book", stock: 1 },
];
