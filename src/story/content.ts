import type { Background, Ending, Trait } from './types';

export const BACKGROUNDS: Background[] = [
  {
    id: 'farm',
    name: 'Nông Gia Sơn Thôn',
    desc: 'Xóm nhỏ bên núi, cơm không đủ no, nhưng thân thể rắn rỏi và chịu khổ giỏi.',
    cost: 0,
    stats: { the: 2, tam: 1 },
  },
  {
    id: 'merchant',
    name: 'Thương Nhân Tiểu Hộ',
    desc: 'Cha mở tiệm nhỏ ở huyện thành. Biết nhìn người, nhìn giá, và có chút vốn liếng.',
    cost: 0,
    stats: { mi: 2, co: 1 },
    rewards: { linhThach: 200 },
  },
  {
    id: 'orphan',
    name: 'Cô Nhi Lang Thang',
    desc: 'Không nhà không người thân, lớn lên giữa chợ búa. Tỉnh táo và nhạy cảm với nguy hiểm.',
    cost: 0,
    stats: { tam: 2, than: 1 },
    flags: ['orphan'],
  },
  {
    id: 'herbboy',
    name: 'Dược Đồng',
    desc: 'Từ nhỏ đã theo thầy thuốc hái dược, nhận mặt trăm loại cỏ cây.',
    cost: 40,
    stats: { ngo: 2, than: 1 },
    flags: ['herb'],
  },
  {
    id: 'clan',
    name: 'Con Cháu Tiểu Gia Tộc',
    desc: 'Gia tộc nhỏ có chút tiếng tăm, được học chữ, được cấp chút tài nguyên.',
    cost: 60,
    stats: { ngo: 1, mi: 1, the: 1 },
    flags: ['clan'],
    rewards: { linhThach: 300, congPhapDiem: 20 },
  },
  {
    id: 'fallen',
    name: 'Tán Tu Sa Sút',
    desc: 'Cha từng là tán tu, để lại nửa quyển công pháp cũ và một thân thù oán.',
    cost: 90,
    stats: { than: 2, co: 2, mi: -1 },
    flags: ['fallen'],
    rewards: { congPhapDiem: 40 },
  },
];

export const TRAITS: Trait[] = [
  { id: 'cautious', name: 'Thận Trọng', desc: '+2 Tâm cảnh. Bước đi vững, ít khi mạo hiểm quá đà.', cost: 0, stats: { tam: 2 } },
  { id: 'diligent', name: 'Cần Cù', desc: '+1 Thể chất, +1 Ngộ tính.', cost: 0, stats: { the: 1, ngo: 1 } },
  { id: 'greedy', name: 'Tham Tài', desc: '+2 Cơ duyên, -1 Tâm cảnh. Thấy bảo là muốn nhặt.', cost: 20, stats: { co: 2, tam: -1 } },
  { id: 'charming', name: 'Phong Thái', desc: '+2 Mị lực.', cost: 20, stats: { mi: 2 } },
  { id: 'paranoid', name: 'Đa Nghi', desc: '+2 Thần thức, -1 Mị lực.', cost: 20, stats: { than: 2, mi: -1 } },
  { id: 'lucky', name: 'Mệnh Cứng', desc: '+1 Cơ duyên, +5% tỉ lệ thành công mọi phép thử.', cost: 30, stats: { co: 1 }, checkBonus: 0.05 },
  { id: 'longlife', name: 'Trường Thọ', desc: '+50 năm thọ nguyên.', cost: 50, lifespanBonus: 50 },
  { id: 'genius', name: 'Thiên Tư Thông Tuệ', desc: '+3 Ngộ tính, -1 Thể chất.', cost: 60, stats: { ngo: 3, the: -1 } },
];

export const ENDINGS: Ending[] = [
  {
    id: 'e_old_age',
    title: 'Thọ Tận Đạo Tiêu',
    text: 'Thọ nguyên cạn kiệt, ánh đèn trong động phủ lụi dần. Ngươi nhìn về phía cuối con đường tu tiên chưa đi hết, rồi nhắm mắt. Một đời trôi qua, chỉ còn lại ký ức nhạt nhòa.',
    bonus: 5,
  },
  {
    id: 'e_abandon',
    title: 'Buông Tay Nhân Gian',
    text: 'Ngươi dừng bước giữa đường, để mặc dòng đời cuốn đi. Hành trình dang dở, nhưng ký ức vẫn còn đọng lại trong luân hồi.',
    bonus: 0,
  },
  {
    id: 'e_mortal',
    title: 'Phàm Trần An Lạc',
    text: 'Ngươi chọn bỏ lại đạo đồ, trở về sống như một phàm nhân. Con cháu đầy nhà, bếp lửa ấm áp. Có lẽ đó cũng là một loại trường sinh.',
    bonus: 12,
    unlockBackground: 'herbboy',
  },
  {
    id: 'e_killed',
    title: 'Chết Dưới Đao Kiếm',
    text: 'Tu tiên giới không thiếu kẻ sẵn sàng giết người đoạt bảo. Máu ngươi thấm vào đất, và không ai nhớ tên ngươi.',
    bonus: 3,
  },
  {
    id: 'e_mo',
    title: 'Chiếc Bẫy Của Mặc Đại Phu',
    text: 'Ngươi tin nhầm người. Khi thần hồn lão bị đẩy ra khỏi thân thể cũ, ngươi mới hiểu mình chỉ là một cái lò sống.',
    bonus: 6,
    unlockTrait: 'paranoid',
  },
  {
    id: 'e_xinmo',
    title: 'Tâm Ma Phệ Thân',
    text: 'Tâm ma từ lâu đã ẩn trong chấp niệm. Một đêm bế quan, nó nuốt trọn thần thức ngươi.',
    bonus: 4,
  },
  {
    id: 'e_demon',
    title: 'Ma Đạo Nhất Thế',
    text: 'Ngươi bước vào ma đạo, hưởng cả đời tung hoành, rồi bị chính đồng bọn phản bội ở đỉnh phong.',
    bonus: 8,
    unlockBackground: 'fallen',
  },
  {
    id: 'e_gate_nghich',
    title: 'Phá Giới: Nghịch Thiên Chi Môn',
    text: 'Hóa Thần viên mãn, ngươi nhìn thấy bức tường của tiểu thế giới nứt ra. Phía sau là một giới diện nơi người ta dám nghịch chuyển thiên mệnh, tu theo ý chí của chính mình. Ngươi bước qua cánh cổng.',
    bonus: 40,
    gate: 'nghich',
    unlockTrait: 'genius',
  },
  {
    id: 'e_gate_bailuyen',
    title: 'Phá Giới: Bách Luyện Chi Môn',
    text: 'Hóa Thần viên mãn, ngươi nhìn thấy bức tường của tiểu thế giới nứt ra. Phía sau là một giới diện của lò rèn và trăm lần thử thách, nơi chỉ ý chí được tôi luyện mới thành tiên. Ngươi bước qua cánh cổng.',
    bonus: 40,
    gate: 'bailuyen',
    unlockTrait: 'longlife',
  },
  {
    id: 'e_ascend_stay',
    title: 'Trấn Thủ Linh Giới',
    text: 'Ngươi từ chối phá giới, ở lại Linh Giới làm một cột trụ trấn giữ. Nhiều năm sau, người đời vẫn kể về lão tổ không chịu rời đi.',
    bonus: 20,
    unlockBackground: 'clan',
  },
];

export const STAGE_LIFESPAN = [70, 160, 250, 500, 1000, 2000, 4000, 8000, 16000, 40000];

export const BASE_STATS = { the: 4, ngo: 4, than: 4, tam: 4, co: 4, mi: 4 };
export const START_AGE = 10;
export const YEAR_MS = 8000;

export const PHAM_REALM_NAMES: Record<number, string> = {
  2: 'Luyện Khí',
  3: 'Trúc Cơ',
  4: 'Kết Đan',
  5: 'Nguyên Anh',
  6: 'Hóa Thần',
};
