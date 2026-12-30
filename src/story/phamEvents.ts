import type { StoryEvent } from './types';

const BG = {
  village: '/assets/bg/dongfu.webp',
  hill: '/assets/bg/dress_bg_2.webp',
  sect: '/assets/bg/bj_2.webp',
  cave: '/assets/bg/dongfu7.webp',
  cave2: '/assets/bg/dongfu8.webp',
  cave3: '/assets/bg/dongfu9.webp',
  tower: '/assets/bg/tower_bg.webp',
  alchemy: '/assets/bg/sc_yaotong.webp',
  void: '/assets/bg/bg_galaxy.webp',
  tribulation: '/assets/bg/bj_ztzb.webp',
  war: '/assets/bg/zhanshen_bg_2.webp',
};

const NPC = {
  mo: '/assets/npcs/2001001.webp',
  lephi: '/assets/npcs/2002001.webp',
  nam: '/assets/npcs/2004001.webp',
  elder: '/assets/npcs/2003001.webp',
  merchant: '/assets/npcs/2005001.webp',
  evil: '/assets/npcs/2006001.webp',
  girl: '/assets/npcs/2007001.webp',
  silver: '/assets/npcs/2008001.webp',
};

/**
 * Pham Gioi (Pham Nhan Tu Tien) tale.
 * All text is original paraphrase; names and places follow the source novel.
 */
export const PHAM_EVENTS: StoryEvent[] = [
  // ───────────────────────── MAIN ARC ─────────────────────────
  {
    id: 'm_village',
    arc: 'main',
    title: 'Xóm Nhỏ Bên Núi',
    text: 'Mái nhà rơm đen kịt, chăn bông ngả vàng, tiếng ngáy của huynh đệ vọng bên tai. Ngươi tỉnh dậy trong một xóm nhỏ dưới chân núi. Vụ mùa sắp tới, nhà thiếu người làm, nhưng trong thôn đồn rằng có tiên nhân sẽ đến chọn đệ tử.',
    minAge: 10,
    once: true,
    bg: BG.village,
    choices: [
      {
        text: 'Ở nhà phụ giúp việc đồng áng',
        pass: { text: 'Ngươi làm lụng cực nhọc cả mùa, bàn tay chai sạn nhưng gân cốt vững hơn nhiều.', stats: { the: 1, tam: 1 } },
      },
      {
        text: 'Lén tới nhà lão tú tài đọc sách',
        pass: { text: 'Lão tú tài thấy ngươi ham học, cho mượn vài quyển sách cũ. Đầu óc ngươi sáng ra.', stats: { ngo: 1, than: 1 } },
      },
      {
        text: 'Lên núi tìm đồ rừng bán lấy tiền',
        check: { stat: 'co', dc: 5 },
        pass: { text: 'Ngươi nhặt được một cây dược thảo hiếm, bán được giá tốt.', rewards: { linhThach: 60 }, stats: { co: 1 } },
        fail: { text: 'Ngươi lạc đường, ngã trầy da và trở về tay không.', stats: { the: -1 } },
      },
    ],
  },
  {
    id: 'm_bottle',
    arc: 'main',
    title: 'Vật Lạ Trên Sườn Núi',
    text: 'Chiều tà, ngươi trượt chân trên sườn đồi sau thôn và nhìn thấy thứ gì đó lấp lánh dưới bụi cỏ: một chiếc bình nhỏ màu xanh, xỉn màu và chẳng có gì nổi bật.',
    minAge: 11,
    once: true,
    bg: BG.hill,
    choices: [
      {
        text: 'Nhặt về giấu kỹ',
        check: { stat: 'co', dc: 6 },
        pass: {
          text: 'Đêm đó, ngươi thấy chiếc bình rung nhẹ và tỏa ra thứ ánh sáng lạnh. Đây không phải vật phàm. Ngươi quyết định giấu bí mật này cả đời.',
          flags: ['bottle'],
          stats: { co: 2 },
        },
        fail: { text: 'Ngươi nhặt về nhưng chỉ thấy một cái bình cũ. Mấy hôm sau nó bị đứa em làm vỡ mất một góc rồi vứt đi.', stats: { co: 0 } },
      },
      {
        text: 'Bỏ lại, không dám lấy',
        pass: { text: 'Ngươi bước đi mà lòng bồn chồn mãi. Có lẽ cơ duyên không dành cho ngươi.', stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'm_seven_test',
    arc: 'main',
    title: 'Thất Huyền Môn Chiêu Mộ',
    text: 'Thất Huyền Môn cử người tới trấn trên thu nhận đệ tử. Mặc đại phu ngồi trước bàn, ánh mắt đảo nhanh qua đám thiếu niên rồi dừng lại ở ngươi.',
    minAge: 12,
    once: true,
    bg: BG.sect,
    npc: NPC.mo,
    npcName: 'Mặc đại phu',
    choices: [
      {
        text: 'Hết sức thể hiện bản thân',
        check: { stat: 'ngo', dc: 6 },
        pass: { text: 'Mặc đại phu gật đầu, ghi tên ngươi vào danh sách. Ngươi trở thành ký danh đệ tử Thất Huyền Môn.', flags: ['sect_t7'], stats: { ngo: 1 } },
        fail: { text: 'Ngươi quá hồi hộp, nói lắp bắp. Mặc đại phu lắc đầu, chỉ nhận ngươi làm tạp dịch ngoài viện.', flags: ['sect_t7', 'servant'] },
      },
      {
        text: 'Khéo léo lấy lòng, gợi chuyện nhà nghèo',
        req: [{ stat: 'mi', min: 6, label: '' }],
        check: { stat: 'mi', dc: 6 },
        pass: { text: 'Mặc đại phu động lòng trắc ẩn, đặc cách nhận ngươi.', flags: ['sect_t7'], stats: { mi: 1 } },
        fail: { text: 'Lão cười nhạt, nhận ngươi vào làm tạp dịch cho có.', flags: ['sect_t7', 'servant'] },
      },
      {
        text: 'Lặng lẽ rời đi, không tin chuyện tiên nhân',
        pass: { text: 'Ngươi quay lưng về xóm nhỏ. Con đường tu tiên có lẽ còn dài và quanh co hơn.', stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'm_lephi',
    arc: 'main',
    title: 'Sư Huynh Lệ Phi Vũ',
    text: 'Trong sân luyện công của Thất Huyền Môn, Lệ Phi Vũ, một sư huynh nổi tiếng kiêu ngạo, chặn ngươi lại, đòi kiểm tra "bản lĩnh sư đệ mới".',
    minAge: 13,
    once: true,
    needFlags: ['sect_t7'],
    bg: BG.sect,
    npc: NPC.lephi,
    npcName: 'Lệ Phi Vũ',
    choices: [
      {
        text: 'Giao thủ một trận',
        check: { stat: 'the', dc: 7 },
        pass: { text: 'Ngươi thắng sát nút. Lệ Phi Vũ nhíu mày nhưng bắt đầu nhìn ngươi bằng ánh mắt khác.', flags: ['lephi_rival'], stats: { the: 1, tam: 1 } },
        fail: { text: 'Ngươi bị đánh ngã nhưng không cầu xin. Lệ Phi Vũ cười khẩy rồi bỏ đi.', stats: { the: -1, tam: 1 } },
      },
      {
        text: 'Nhún nhường, mời hắn chén trà',
        pass: { text: 'Lệ Phi Vũ ngạc nhiên rồi dịu giọng. Từ đó hắn không gây khó dễ ngươi nữa.', flags: ['lephi_friend'], stats: { mi: 1 } },
      },
    ],
  },
  {
    id: 'm_mo_teach',
    arc: 'main',
    title: 'Mặc Đại Phu Truyền Công',
    text: 'Mặc đại phu gọi ngươi vào phòng riêng, trao cho ngươi một quyển công pháp nhập môn. Lão nói giọng ôn hòa, nhưng ngươi không rõ vì sao lại thấy gáy lạnh toát.',
    minAge: 14,
    once: true,
    needFlags: ['sect_t7'],
    bg: BG.cave2,
    npc: NPC.mo,
    npcName: 'Mặc đại phu',
    choices: [
      {
        text: 'Cảm kích nhận lấy, hết lòng tu luyện',
        pass: { text: 'Ngươi chăm chỉ luyện công theo lời lão. Tiến cảnh nhanh nhưng lòng ngươi không thể yên.', flags: ['mo_trust'], stats: { ngo: 1 }, rewards: { congPhapDiem: 15 } },
      },
      {
        text: 'Nhận lấy nhưng âm thầm quan sát lão',
        check: { stat: 'than', dc: 6 },
        pass: { text: 'Ngươi phát hiện lão thường nhìn ngươi như nhìn một món hàng. Ngươi âm thầm cảnh giác.', flags: ['mo_suspect'], stats: { than: 1, tam: 1 }, rewards: { congPhapDiem: 10 } },
        fail: { text: 'Ngươi chẳng nhận ra điều gì bất thường. Cứ thế an tâm luyện công.', flags: ['mo_trust'], rewards: { congPhapDiem: 10 } },
      },
      {
        text: 'Từ chối, nói muốn tự tìm đường',
        pass: { text: 'Mặc đại phu nheo mắt rồi cười: "Cũng được". Nhưng ánh nhìn của lão khiến ngươi nhớ mãi.', flags: ['mo_suspect'], stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'm_qi_entry',
    arc: 'main',
    title: 'Linh Khí Nhập Thể',
    text: 'Sau vô số đêm ngồi thiền, một luồng khí ấm áp len lỏi trong kinh mạch rồi hòa vào đan điền. Ngươi cuối cùng cũng chạm tới ngưỡng cửa Luyện Khí.',
    minStage: 2,
    once: true,
    bg: BG.cave,
    choices: [
      {
        text: 'Giữ bí mật, tiếp tục tu luyện âm thầm',
        pass: { text: 'Ngươi giấu kỹ tu vi, chỉ lộ ra ba phần. Con đường phía trước còn dài.', stats: { tam: 1 }, flags: ['hide_power'] },
      },
      {
        text: 'Báo với sư môn để lĩnh phần thưởng',
        pass: { text: 'Sư môn ban cho ngươi chút tài nguyên khích lệ.', rewards: { linhThach: 120, congPhapDiem: 15 }, stats: { mi: 1 } },
      },
    ],
  },
  {
    id: 'm_mo_betray',
    arc: 'main',
    title: 'Bộ Mặt Thật Của Lão',
    text: 'Đêm trăng khuyết, Mặc đại phu đứng chặn ngay cửa phòng ngươi, giọng đã không còn ôn hòa: "Thân thể này của ngươi, lão phu đã chờ lâu rồi." Chiếc trận pháp quanh phòng bỗng sáng lên.',
    minAge: 15,
    minStage: 2,
    once: true,
    needFlags: ['sect_t7'],
    bg: BG.cave3,
    npc: NPC.mo,
    npcName: 'Mặc đại phu',
    choices: [
      {
        text: 'Dùng bình nhỏ bí ẩn để đối phó',
        req: [{ flag: 'bottle', label: 'Cần có chiếc bình nhỏ' }],
        pass: { text: 'Dịch lục trong bình giúp ngươi chống đỡ đòn đoạt xá. Lão kinh hãi tháo chạy, ngươi nhặt được tàn tích đan dược của lão.', rewards: { linhThach: 400, congPhapDiem: 30 }, stats: { tam: 2, co: 1 }, flags: ['mo_defeated'] },
      },
      {
        text: 'Liều mạng đột phá vòng vây',
        check: { stat: 'the', dc: 9 },
        pass: { text: 'Ngươi phá cửa sổ mà chạy, thoát được trong gang tấc. Từ đó ngươi trở thành kẻ trốn chạy khỏi Thất Huyền Môn.', stats: { the: 1, tam: 1 }, flags: ['mo_escaped'] },
        fail: { text: 'Ngươi bị trận pháp khóa chặt. Thần hồn lão tràn vào, ý thức ngươi mờ dần...', die: 'e_mo' },
      },
      {
        text: 'Giả vờ khuất phục, chờ cơ hội phản kích',
        check: { stat: 'tam', dc: 8 },
        pass: { text: 'Ngươi nhẫn nhịn đến khoảnh khắc lão lơ là nhất, tung đòn bất ngờ. Lão bị thương nặng bỏ đi.', stats: { tam: 2, than: 1 }, flags: ['mo_defeated'], rewards: { linhThach: 200 } },
        fail: { text: 'Lão nhìn thấu ý đồ của ngươi chỉ bằng một ánh mắt...', die: 'e_mo' },
      },
    ],
  },
  {
    id: 'm_wander',
    arc: 'main',
    title: 'Ngả Đường Tán Tu',
    text: 'Không có sư môn che chở, ngươi nhìn quanh: tiên lộ tuy rộng nhưng hiểm ác, và kẻ yếu thì chẳng ai chờ đợi. Một tán tu già bán cho ngươi tin đồn về Hoàng Phong Cốc đang chiêu mộ.',
    minAge: 17,
    minStage: 2,
    once: true,
    notFlags: ['sect_t7'],
    bg: BG.hill,
    npc: NPC.merchant,
    npcName: 'Tán tu già',
    choices: [
      {
        text: 'Trả linh thạch mua tin tức rồi tới Hoàng Phong Cốc',
        pass: { text: 'Tin tức của lão đáng giá. Ngươi tới Hoàng Phong Cốc đúng dịp họ cần người.', rewards: { linhThach: -80 }, flags: ['hpc_ready'], stats: { co: 1 } },
      },
      {
        text: 'Tự mình bôn ba tìm cơ duyên',
        check: { stat: 'co', dc: 7 },
        pass: { text: 'Ngươi tình cờ nhặt được một số vật phẩm hữu ích trên đường.', rewards: { linhThach: 250, congPhapDiem: 20 }, stats: { co: 1 } },
        fail: { text: 'Chuyến đi dài vô ích, tiêu hết lương khô.', stats: { the: -1 } },
      },
    ],
  },
  {
    id: 'm_hpc',
    arc: 'main',
    title: 'Hoàng Phong Cốc',
    text: 'Hoàng Phong Cốc nổi tiếng với dược viên rộng lớn và đan dược chất lượng. Họ đang thiếu người trông coi linh dược, đãi ngộ khá hậu hĩnh.',
    minAge: 18,
    minStage: 2,
    once: true,
    bg: BG.alchemy,
    choices: [
      {
        text: 'Xin vào làm dược đồng, học luyện đan',
        req: [{ stat: 'ngo', min: 6, label: '' }],
        pass: { text: 'Ngươi bắt đầu nhận biết các loại linh dược và học nhóm lửa luyện đan.', flags: ['hpc_member', 'alchemy'], stats: { ngo: 1, than: 1 }, rewards: { congPhapDiem: 30 } },
      },
      {
        text: 'Xin làm hộ vệ dược viên',
        check: { stat: 'the', dc: 7 },
        pass: { text: 'Ngươi được nhận làm hộ vệ, lương bổng cao hơn.', flags: ['hpc_member'], rewards: { linhThach: 300 }, stats: { the: 1 } },
        fail: { text: 'Họ chê ngươi chưa đủ tu vi, chỉ giao việc vặt.', flags: ['hpc_member'], rewards: { linhThach: 80 } },
      },
      {
        text: 'Lén trộm vài gốc linh dược rồi bỏ đi',
        check: { stat: 'than', dc: 8 },
        pass: { text: 'Ngươi thoát thân mà không ai phát giác, túi đầy dược liệu.', rewards: { linhThach: 500 }, karma: -2, flags: ['thief'] },
        fail: { text: 'Bị bắt tại trận. Bọn họ đánh gãy gân tay rồi thả ngươi đi.', stats: { the: -2, tam: -1 }, karma: -2, flags: ['thief'] },
      },
    ],
  },
  {
    id: 'm_demon_war',
    arc: 'main',
    title: 'Chính Ma Đại Chiến',
    text: 'Quỷ Linh Môn, Hóa Đao Ổ, Hợp Hoan Tông và các thế lực ma đạo cùng nổi lên, tiến đánh các môn phái chính đạo. Khói lửa bốc lên khắp nơi, không ai có thể đứng ngoài cuộc.',
    minAge: 22,
    minStage: 2,
    once: true,
    bg: BG.war,
    choices: [
      {
        text: 'Gia nhập chính đạo, tòng quân chống ma',
        pass: { text: 'Ngươi chiến đấu giữa sóng gió, công lao được ghi nhận.', rewards: { linhThach: 350, congPhapDiem: 35 }, stats: { the: 1, tam: 1 }, karma: 3, flags: ['orthodox'] },
      },
      {
        text: 'Nương nhờ ma đạo, lấy chiến lợi phẩm',
        check: { stat: 'tam', dc: 8 },
        pass: { text: 'Ma đạo trọng người có thực lực. Ngươi vơ vét đủ kiểu bảo vật.', rewards: { linhThach: 800, congPhapDiem: 50 }, karma: -4, flags: ['demonic'] },
        fail: { text: 'Nhóm ma đạo ngươi theo bị tiêu diệt. Ngươi chết trong biển lửa.', die: 'e_killed' },
      },
      {
        text: 'Trốn vào hang sâu, bế quan đợi sóng gió qua',
        pass: { text: 'Ngươi lặn xuống hai năm. Khi bước ra, thế cục đã khác, tu vi của ngươi vững thêm một bậc.', years: 2, stats: { tam: 1, ngo: 1 } },
      },
    ],
  },
  {
    id: 'm_foundation',
    arc: 'main',
    title: 'Trúc Cơ Thành Công',
    text: 'Linh lực ngưng tụ như dòng nước chảy vào hồ lớn, nền móng đạo cơ được xây dựng. Ngươi thoát khỏi hàng ngũ phàm tu, chính thức là một Trúc Cơ tu sĩ.',
    minStage: 3,
    once: true,
    bg: BG.cave,
    choices: [
      {
        text: 'Mở tiệc ăn mừng, kết giao đồng đạo',
        pass: { text: 'Tin ngươi Trúc Cơ lan nhanh, nhiều người tới chúc mừng và cho quà.', rewards: { linhThach: 600 }, stats: { mi: 2 } },
      },
      {
        text: 'Im lặng ẩn tu, củng cố tu vi',
        pass: { text: 'Ngươi bế quan một thời gian, tu vi vững như bàn thạch.', years: 3, stats: { tam: 1, than: 1 }, rewards: { congPhapDiem: 40 } },
      },
    ],
  },
  {
    id: 'm_nam_cung',
    arc: 'main',
    title: 'Gặp Nam Cung Uyển',
    text: 'Trong một buổi phiên chợ ở Thiên Nam, ngươi vô tình bị cuốn vào tranh chấp giữa một nữ tu áo trắng và hai gã đại hán. Nữ tu ấy là Nam Cung Uyển, đệ tử một môn phái ẩn thế.',
    minAge: 30,
    minStage: 3,
    once: true,
    bg: BG.sect,
    npc: NPC.nam,
    npcName: 'Nam Cung Uyển',
    choices: [
      {
        text: 'Ra tay giúp đỡ',
        check: { stat: 'the', dc: 9 },
        pass: { text: 'Ngươi đánh lui hai gã. Nam Cung Uyển nhìn ngươi một lúc rồi cười: "Món nợ này ta nhớ".', flags: ['nam_friend'], stats: { mi: 1, tam: 1 }, karma: 2 },
        fail: { text: 'Ngươi bị thương nhẹ nhưng cuối cùng nàng ra tay xoay chuyển cục diện.', flags: ['nam_friend'], stats: { the: -1 }, karma: 1 },
      },
      {
        text: 'Đứng ngoài quan sát, không dây vào rắc rối',
        pass: { text: 'Ngươi lặng lẽ rời đi. Một cơ hội xuất hiện, rồi trôi qua.', stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'm_yen',
    arc: 'main',
    title: 'Yến Gia Gây Khó Dễ',
    text: 'Một gia tộc tu tiên tên Yến gia để mắt tới tài vật của ngươi. Gia chủ cho người mời ngươi tới "bàn việc hợp tác".',
    minAge: 32,
    minStage: 3,
    once: true,
    bg: BG.tower,
    choices: [
      {
        text: 'Dùng trận pháp tập kích, diệt trừ hậu họa',
        check: { stat: 'than', dc: 10 },
        pass: { text: 'Ngươi bày trận thật khéo, làm cho họ trở tay không kịp. Tài bảo của họ rơi vào tay ngươi.', rewards: { linhThach: 1200, congPhapDiem: 60 }, karma: -3, stats: { than: 1 } },
        fail: { text: 'Trận pháp bị phá, ngươi bị đả thương nặng, phải chạy thoát thân.', stats: { the: -1, tam: -1 }, rewards: { linhThach: -80 } },
      },
      {
        text: 'Giao ra một nửa tài vật cầu bình an',
        pass: { text: 'Yến gia hài lòng. Họ để ngươi đi nhưng từ nay luôn khinh thường ngươi.', stats: { mi: -1, tam: 1 } },
      },
      {
        text: 'Rời Thiên Nam, đi xa tránh họa',
        pass: { text: 'Ngươi dời đi xa, bỏ lại mọi ràng buộc phía sau.', stats: { co: 1 }, years: 1 },
      },
    ],
  },
  {
    id: 'm_core',
    arc: 'main',
    title: 'Kết Đan Đại Quan',
    text: 'Trong tĩnh thất, linh lực toàn thân cuộn lại thành một viên kim đan sáng như mặt trời nhỏ. Bước ngoặt từ tu sĩ bình thường thành cường giả một phương, nhưng kèm theo là kiếp nạn.',
    minStage: 4,
    once: true,
    bg: BG.tribulation,
    choices: [
      {
        text: 'Nuốt thêm đan dược trợ lực kết đan',
        pass: { text: 'Đan dược giúp ngươi thành công dễ hơn, nhưng độc tính để lại tâm ma nhỏ.', rewards: { congPhapDiem: 60 }, stats: { ngo: 1, tam: -1 } },
      },
      {
        text: 'Dựa hoàn toàn vào bản thân',
        check: { stat: 'tam', dc: 9 },
        pass: { text: 'Ngươi vượt qua với kim đan hoàn mỹ, đạo cơ vững vàng.', stats: { tam: 2, than: 1 }, rewards: { thienCoThach: 2 } },
        fail: { text: 'Linh lực bạo loạn, ngươi chịu trọng thương nhưng cuối cùng vẫn thành công, kim đan có chút tì vết.', stats: { the: -1 } },
      },
    ],
  },
  {
    id: 'm_star_sea',
    arc: 'main',
    title: 'Loạn Tinh Hải',
    text: 'Ngươi nghe tin Loạn Tinh Hải là nơi cơ duyên và tử vong cùng sinh. Yêu thú cấp cao, tu sĩ vô pháp vô thiên, và những mỏ tài nguyên khổng lồ.',
    minAge: 40,
    minStage: 4,
    once: true,
    bg: BG.void,
    choices: [
      {
        text: 'Tự mình lên thuyền đến đó',
        check: { stat: 'co', dc: 9 },
        pass: { text: 'Ngươi đặt chân lên hòn đảo hoang đầu tiên và tìm thấy một kho báu của tu sĩ cổ.', rewards: { linhThach: 2000, congPhapDiem: 80, thienCoThach: 3 }, stats: { co: 1 } },
        fail: { text: 'Bão tố nổi lên. Ngươi mất hết hành lý, may mà sống sót.', stats: { the: -1 }, rewards: { linhThach: -80 } },
      },
      {
        text: 'Gia nhập một đoàn thuyền hộ tống',
        pass: { text: 'Ngươi đi cùng đoàn thuyền, an toàn nhưng chia phần thấp.', rewards: { linhThach: 900, congPhapDiem: 40 }, stats: { mi: 1 } },
      },
    ],
  },
  {
    id: 'm_thunder_bamboo',
    arc: 'main',
    title: 'Tin Đồn Thiên Lôi Trúc',
    text: 'Có lời đồn về một rừng Thiên Lôi Trúc sâu trong hiểm địa. Loại trúc này là khắc tinh của mọi tà vật và là vật liệu cực quý để luyện bảo.',
    minAge: 45,
    minStage: 4,
    once: true,
    bg: BG.cave3,
    choices: [
      {
        text: 'Mạo hiểm tìm kiếm',
        check: { stat: 'than', dc: 11 },
        pass: { text: 'Ngươi đột nhập thành công, hái lấy vài cây Thiên Lôi Trúc trưởng thành.', rewards: { thienCoThach: 5, congPhapDiem: 70 }, stats: { than: 1, co: 1 } },
        fail: { text: 'Lôi quang giáng xuống, ngươi bị thương nặng nhưng thoát thân được.', stats: { the: -2 } },
      },
      {
        text: 'Bán tin tức cho các thế lực lớn',
        pass: { text: 'Một món tiền lớn tới tay ngươi, không cần mạo hiểm.', rewards: { linhThach: 1500 }, stats: { mi: 1 } },
      },
    ],
  },
  {
    id: 'm_star_palace',
    arc: 'main',
    title: 'Tinh Cung Biến Loạn',
    text: 'Tinh Cung, thế lực thống trị một vùng Loạn Tinh Hải, rơi vào hỗn chiến. Các cường giả Kết Đan và Nguyên Anh đều kéo tới, cả vùng biển nhuốm máu.',
    minAge: 55,
    minStage: 4,
    once: true,
    bg: BG.war,
    choices: [
      {
        text: 'Đứng bên Tinh Cung',
        pass: { text: 'Ngươi chiến đấu vì Tinh Cung và được ban thưởng khi chiến thắng.', rewards: { linhThach: 2500, congPhapDiem: 100 }, karma: 2 },
      },
      {
        text: 'Hùa theo kẻ địch thừa nước đục thả câu',
        check: { stat: 'tam', dc: 11 },
        pass: { text: 'Ngươi vơ vét được khối lợi ích rồi biến mất trước khi chiến sự kết thúc.', rewards: { linhThach: 4000 }, karma: -3, flags: ['thief'] },
        fail: { text: 'Bị truy sát tới cùng. Ngươi chết trên mặt biển lạnh lẽo.', die: 'e_killed' },
      },
    ],
  },
  {
    id: 'm_nascent',
    arc: 'main',
    title: 'Nguyên Anh Xuất Khiếu',
    text: 'Một đứa bé nhỏ xíu, khuôn mặt giống hệt ngươi, ngồi xếp bằng trong đan điền, mở mắt mỉm cười. Nguyên Anh đã thành, ngươi chính thức bước vào hàng ngũ lão tổ.',
    minStage: 5,
    once: true,
    bg: BG.tribulation,
    choices: [
      {
        text: 'Cho Nguyên Anh đi du ngoạn thế giới thần thức',
        check: { stat: 'than', dc: 12 },
        pass: { text: 'Nguyên Anh dạo chơi khắp nơi mà không bị gì. Cảm ngộ của ngươi sâu thêm.', stats: { than: 2, ngo: 1 } },
        fail: { text: 'Nguyên Anh bị cương phong cuốn đi một đoạn, ngươi phải tổn hao tinh khí để kéo về.', stats: { the: -1, than: -1 } },
      },
      {
        text: 'Giấu tin Nguyên Anh, tiếp tục ẩn cư',
        pass: { text: 'Không ai biết ngươi đã thành Nguyên Anh. Một lợi thế hiếm có.', stats: { tam: 1 }, flags: ['hide_power'] },
      },
    ],
  },
  {
    id: 'm_great_tsin',
    arc: 'main',
    title: 'Đại Tấn Chiến Dịch',
    text: 'Chiến sự lan rộng ở Đại Tấn, nhiều tu sĩ cấp cao bị cuốn vào. Một trọng bảo xuất thế, và các lão tổ Nguyên Anh đều nhắm tới.',
    minAge: 80,
    minStage: 5,
    once: true,
    bg: BG.war,
    choices: [
      {
        text: 'Tham gia tranh bảo',
        check: { stat: 'the', dc: 13 },
        pass: { text: 'Ngươi liều mạng đoạt được trọng bảo từ tay các lão tổ khác.', rewards: { linhThach: 6000, thienCoThach: 6, congPhapDiem: 150 }, stats: { the: 1, tam: 1 }, karma: -1 },
        fail: { text: 'Ngươi bị trọng thương. Mất cả bảo vật lẫn tài nguyên tích góp.', stats: { the: -2 } },
      },
      {
        text: 'Làm trung gian, bán vật tư cho các bên',
        pass: { text: 'Tiền tới như nước. Ngươi không cần dính máu.', rewards: { linhThach: 4000 }, stats: { mi: 2 } },
      },
    ],
  },
  {
    id: 'm_spirit_realm',
    arc: 'main',
    title: 'Phi Thăng Linh Giới',
    text: 'Thiên địa bỗng đổi sắc, một cánh cổng ánh sáng mở ra trên không. Tu sĩ Nguyên Anh đỉnh phong có thể phi thăng lên Linh Giới, nơi linh khí nồng nặc gấp mười lần, đồng thời cạnh tranh khốc liệt hơn nhiều.',
    minAge: 100,
    minStage: 5,
    once: true,
    bg: BG.void,
    choices: [
      {
        text: 'Bước vào cổng phi thăng',
        pass: { text: 'Linh khí ập vào người như thủy triều. Ngươi đặt chân lên Linh Giới, một thế giới rộng lớn hơn bao giờ hết.', flags: ['linh_gioi'], stats: { co: 1, ngo: 1 }, rewards: { thienCoThach: 8 } },
      },
      {
        text: 'Ở lại, chờ thời cơ tốt hơn',
        pass: { text: 'Ngươi bỏ qua cơ hội, nhưng cơ hội ấy sẽ không bao giờ quay lại.', stats: { tam: 1 }, years: 5 },
      },
    ],
  },
  {
    id: 'm_silver_moon',
    arc: 'main',
    title: 'Ngân Nguyệt Chi Duyên',
    text: 'Ở Linh Giới, ngươi gặp Ngân Nguyệt, một nữ tu có thân phận bí ẩn, mắt sáng như trăng bạc. Nàng đề nghị hợp tác thám hiểm một di tích cổ.',
    minAge: 120,
    minStage: 5,
    once: true,
    needFlags: ['linh_gioi'],
    bg: BG.cave,
    npc: NPC.silver,
    npcName: 'Ngân Nguyệt',
    choices: [
      {
        text: 'Chấp nhận hợp tác với nàng',
        check: { stat: 'mi', dc: 10 },
        pass: { text: 'Nàng đáp lại sự tin tưởng của ngươi. Di tích mang lại thu hoạch vượt sức tưởng tượng.', flags: ['silver_ally'], rewards: { thienCoThach: 10, congPhapDiem: 200 }, stats: { mi: 1, co: 1 } },
        fail: { text: 'Nàng giữ khoảng cách cảnh giác. Chuyến thám hiểm chỉ thu được chút ít.', rewards: { linhThach: 2000 } },
      },
      {
        text: 'Từ chối, tự mình đi',
        pass: { text: 'Ngươi chọn con đường cô độc một mình.', stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'm_deity',
    arc: 'main',
    title: 'Hóa Thần Chi Kiếp',
    text: 'Mây đen vần vũ, lôi vân tụ lại phủ kín cả bầu trời. Bước cuối cùng của tiểu thế giới này là Hóa Thần: bỏ xác phàm, thần thức trùng sinh. Thiên kiếp cũng khủng khiếp hơn bất kỳ lần nào.',
    minStage: 6,
    once: true,
    bg: BG.tribulation,
    choices: [
      {
        text: 'Một mình đón thiên kiếp',
        check: { stat: 'tam', dc: 13 },
        pass: { text: 'Ngươi cắn răng chịu từng đạo lôi kiếp. Khi mây tan, ngươi đứng đó, đã là Hóa Thần tu sĩ.', stats: { tam: 2, than: 2 }, flags: ['hoathan'], rewards: { thienCoThach: 10 } },
        fail: { text: 'Đạo lôi cuối cùng quá mạnh, nhưng ngươi miễn cưỡng chống đỡ được, thân thể rạn nứt nhưng thần thức nguyên vẹn.', stats: { the: -2, than: 1 }, flags: ['hoathan'] },
      },
      {
        text: 'Dùng bảo vật hộ thân, mượn ngoại lực',
        pass: { text: 'Bảo vật vỡ vụn, nhưng ngươi vượt kiếp an toàn.', flags: ['hoathan'], stats: { tam: 1 }, rewards: { linhThach: -80 } },
      },
    ],
  },
  {
    id: 'm_gateway',
    arc: 'main',
    title: 'Phá Vỡ Tiểu Thế Giới',
    text: 'Khi thần thức trùng sinh, ngươi nhìn thấy ranh giới mong manh của thế giới này, như tấm màn mỏng sắp rách. Ngoài kia có vô số giới diện song song, hai cánh cổng đang rung lên đáp lại cảm ứng của ngươi.',
    minStage: 6,
    once: true,
    needFlags: ['hoathan'],
    bg: BG.void,
    choices: [
      {
        text: 'Bước vào cánh cổng Nghịch Thiên (giới diện của kẻ dám nghịch mệnh)',
        pass: { text: 'Ngươi bước vào trong. Thế giới cũ rơi xuống như một giấc mơ.', die: 'e_gate_nghich' },
      },
      {
        text: 'Bước vào cánh cổng Bách Luyện (giới diện của lò lửa và ý chí)',
        pass: { text: 'Ngươi bước vào trong. Thế giới cũ rơi xuống như một giấc mơ.', die: 'e_gate_bailuyen' },
      },
      {
        text: 'Ở lại Linh Giới, trấn thủ một phương',
        pass: { text: 'Ngươi quay lưng với cánh cổng. Có lẽ đó cũng là một lựa chọn.', die: 'e_ascend_stay' },
      },
    ],
  },

  // ───────────────────────── RANDOM EVENTS ─────────────────────────
  {
    id: 'r_merchant',
    arc: 'rand',
    title: 'Thương Nhân Lữ Hành',
    text: 'Một thương nhân đi ngang mời chào đủ thứ bùa phù và dược thảo. Hắn bảo có món hời, chỉ hôm nay.',
    maxStage: 3,
    bg: BG.village,
    npc: NPC.merchant,
    npcName: 'Thương nhân',
    choices: [
      {
        text: 'Mặc cả tới cùng',
        check: { stat: 'mi', dc: 6 },
        pass: { text: 'Ngươi ép giá thành công, vớ được món đồ tốt.', rewards: { linhThach: 120 }, stats: { mi: 1 } },
        fail: { text: 'Hắn bỏ đi, không bán nữa.' },
      },
      {
        text: 'Bỏ ra ít tiền mua lấy bùa hộ thân',
        pass: { text: 'Ngươi có thêm chút an tâm.', stats: { tam: 1 }, rewards: { linhThach: -80 } },
      },
    ],
  },
  {
    id: 'r_herb',
    arc: 'rand',
    title: 'Linh Thảo Ven Đường',
    text: 'Ven con đường mòn, vài gốc linh thảo mọc lẻ loi, tỏa ra linh khí nhàn nhạt.',
    maxStage: 4,
    choices: [
      {
        text: 'Cẩn thận hái và bảo quản',
        check: { stat: 'ngo', dc: 6 },
        pass: { text: 'Ngươi hái đúng cách, linh thảo nguyên vẹn dược tính.', rewards: { linhThach: 150 }, stats: { ngo: 1 } },
        fail: { text: 'Ngươi làm hỏng rễ cây, giá trị giảm hẳn.', rewards: { linhThach: 30 } },
      },
      {
        text: 'Ăn luôn tại chỗ',
        check: { stat: 'the', dc: 7 },
        pass: { text: 'Linh khí tan vào cơ thể, thân thể khỏe hơn.', stats: { the: 1 } },
        fail: { text: 'Dược lực quá mạnh khiến ngươi nôn mửa cả ngày.', stats: { the: -1 } },
      },
    ],
  },
  {
    id: 'r_bandit',
    arc: 'rand',
    title: 'Cường Đạo Chặn Đường',
    text: 'Ba gã cầm đao chặn đường, đòi ngươi giao hết tiền bạc.',
    maxStage: 3,
    choices: [
      {
        text: 'Giao tiền cầu bình an',
        pass: { text: 'Chúng lấy tiền rồi để ngươi đi.', rewards: { linhThach: -80 }, stats: { tam: -1 } },
      },
      {
        text: 'Chiến đấu',
        check: { stat: 'the', dc: 7 },
        pass: { text: 'Ngươi đánh gục bọn chúng, lấy lại tiền và chiếm thêm chút lộc.', rewards: { linhThach: 140 }, stats: { the: 1 } },
        fail: { text: 'Ngươi bị đánh bầm dập, mất hết tiền.', stats: { the: -1 } },
      },
      {
        text: 'Hù dọa bằng khí thế tu sĩ',
        req: [{ minStage: 2, label: 'Cần đã nhập Luyện Khí' }],
        check: { stat: 'than', dc: 6 },
        pass: { text: 'Chúng tái mặt bỏ chạy, để lại cả đao.', stats: { tam: 1 } },
        fail: { text: 'Chúng không tin, đánh ngươi một trận.', stats: { the: -1 } },
      },
    ],
  },
  {
    id: 'r_illness',
    arc: 'rand',
    title: 'Bệnh Nặng Đột Ngột',
    text: 'Một cơn bệnh lạ kéo đến khiến ngươi sốt cao nhiều ngày. Các lão y trong vùng đều bó tay.',
    maxStage: 3,
    choices: [
      {
        text: 'Cắn răng chịu đựng',
        check: { stat: 'the', dc: 6 },
        pass: { text: 'Ngươi vượt qua, thân thể tôi luyện thêm.', stats: { the: 1, tam: 1 } },
        fail: { text: 'Bệnh nặng tới mức ngươi không thể cầm cự được nữa...', die: 'e_killed' },
      },
      {
        text: 'Tìm thầy thuốc thật giỏi, bỏ tiền ra',
        pass: { text: 'Thầy thuốc chữa khỏi cho ngươi, nhưng hết cả vốn liếng.', rewards: { linhThach: -80 } },
      },
    ],
  },
  {
    id: 'r_taoist',
    arc: 'rand',
    title: 'Ngộ Đạo Dưới Trăng',
    text: 'Đêm trăng sáng, tâm cảnh ngươi bỗng lắng xuống. Từng sợi linh khí chuyển động, như thể thiên địa đang thì thầm.',
    minStage: 2,
    bg: BG.cave,
    choices: [
      {
        text: 'Ngồi xuống tĩnh tọa tới sáng',
        check: { stat: 'ngo', dc: 8 },
        pass: { text: 'Ngươi nắm bắt được một tia ngộ đạo hiếm hoi.', stats: { ngo: 2 }, rewards: { congPhapDiem: 25 } },
        fail: { text: 'Ngươi ngủ gật vào nửa đêm. Cơ duyên trôi mất.' },
      },
      {
        text: 'Bỏ qua, đi nghỉ',
        pass: { text: 'Một đêm yên ổn.', stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'r_auction',
    arc: 'rand',
    title: 'Hội Đấu Giá Phường Thị',
    text: 'Phường thị tổ chức một buổi đấu giá nhỏ. Vài món bảo vật được đem ra, trong đó có một khối khoáng thạch kỳ lạ.',
    minStage: 2,
    maxStage: 5,
    bg: BG.tower,
    choices: [
      {
        text: 'Tranh giá khối khoáng thạch',
        check: { stat: 'co', dc: 8 },
        pass: { text: 'Mua được với giá hời, bên trong là một loại tinh thạch hiếm.', rewards: { linhThach: 400, thienCoThach: 1 }, stats: { co: 1 } },
        fail: { text: 'Bị người khác cạnh tranh, ngươi chỉ mất tiền thuê chỗ ngồi.', rewards: { linhThach: -80 } },
      },
      {
        text: 'Ngồi xem cho biết',
        pass: { text: 'Ngươi nghe được vài tin đồn thú vị.', stats: { than: 1 } },
      },
    ],
  },
  {
    id: 'r_demon_hunter',
    arc: 'rand',
    title: 'Ma Tu Truy Sát',
    text: 'Một ma tu lẻn theo ngươi mấy ngày, rõ ràng đã nhắm vào túi tiền của ngươi.',
    minStage: 2,
    maxStage: 5,
    choices: [
      {
        text: 'Bày bẫy phản công',
        check: { stat: 'than', dc: 9 },
        pass: { text: 'Hắn rơi vào bẫy. Ngươi thu được vật phẩm trên người hắn.', rewards: { linhThach: 500, congPhapDiem: 25 }, karma: 1, stats: { than: 1 } },
        fail: { text: 'Hắn nhận ra bẫy và đánh trả. Ngươi bị thương, tháo chạy.', stats: { the: -1 } },
      },
      {
        text: 'Dùng thuật độn tẩu bỏ chạy',
        pass: { text: 'Ngươi thoát được nhưng mất hết dấu vết của nơi đang ở.', stats: { tam: -1 } },
      },
    ],
  },
  {
    id: 'r_secret_realm',
    arc: 'rand',
    title: 'Bí Cảnh Nhỏ Mở Cửa',
    text: 'Một bí cảnh cổ xưa mở cửa trong thời gian ngắn. Nhiều tu sĩ đổ xô tới tìm cơ duyên.',
    minStage: 2,
    choices: [
      {
        text: 'Xông vào sâu trong bí cảnh',
        check: { stat: 'co', dc: 10 },
        pass: { text: 'Ngươi gặp được vật phẩm tốt hiếm có.', rewards: { linhThach: 800, thienCoThach: 2, congPhapDiem: 50 }, stats: { co: 1 } },
        fail: { text: 'Ngươi bị bẫy cấm chế đánh trọng thương.', stats: { the: -2 } },
      },
      {
        text: 'Chỉ loanh quanh rìa ngoài',
        pass: { text: 'Ngươi thu được chút ít vật liệu thông thường.', rewards: { linhThach: 150 } },
      },
    ],
  },
  {
    id: 'r_inner_demon',
    arc: 'rand',
    title: 'Tâm Ma Quấy Nhiễu',
    text: 'Trong lúc bế quan, những ký ức đau khổ nhất ùa về. Bóng đen nhỏ xíu hiện ra thì thầm bên tai.',
    minStage: 3,
    choices: [
      {
        text: 'Đối mặt, nhìn thẳng vào nó',
        check: { stat: 'tam', dc: 10 },
        pass: { text: 'Ngươi chấp nhận nỗi đau, tâm cảnh vững hơn.', stats: { tam: 2 } },
        fail: { text: 'Bóng đen cười lớn, từng chút gặm nhấm thần trí ngươi...', die: 'e_xinmo' },
      },
      {
        text: 'Uống đan an thần, ép nó xuống',
        pass: { text: 'Tâm ma tạm thời lắng xuống, nhưng chưa biến mất.', stats: { tam: -1 }, rewards: { linhThach: -80 } },
      },
    ],
  },
  {
    id: 'r_old_friend',
    arc: 'rand',
    title: 'Cố Nhân Gặp Lại',
    text: 'Ngươi tình cờ gặp lại một người quen cũ. Hắn đã già đi nhiều, tu vi không tiến, ánh mắt đầy mệt mỏi.',
    minStage: 3,
    choices: [
      {
        text: 'Chia sẻ một ít tài nguyên',
        pass: { text: 'Hắn cảm kích rơi lệ. Ngươi cảm thấy thanh thản.', karma: 2, stats: { tam: 1 }, rewards: { linhThach: -80 } },
      },
      {
        text: 'Cười chào rồi đi',
        pass: { text: 'Mỗi người một đường, không còn gì để nói.' },
      },
    ],
  },
  {
    id: 'r_ancient_tomb',
    arc: 'rand',
    title: 'Cổ Mộ Tu Sĩ',
    text: 'Dưới đáy một khe nứt, ngươi phát hiện một ngôi mộ của tu sĩ cổ. Cấm chế vẫn còn lờ mờ.',
    minStage: 3,
    choices: [
      {
        text: 'Phá cấm chế bước vào',
        check: { stat: 'than', dc: 10 },
        pass: { text: 'Ngươi gỡ từng lớp cấm chế, lấy được di vật.', rewards: { linhThach: 1000, congPhapDiem: 60 }, stats: { than: 1 }, karma: -1 },
        fail: { text: 'Cấm chế phản phệ khiến ngươi thương nặng.', stats: { the: -2, than: -1 } },
      },
      {
        text: 'Cúng bái rồi rời đi',
        pass: { text: 'Ngươi thắp một nén hương, lặng lẽ đi.', karma: 2, stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'r_alchemy',
    arc: 'rand',
    title: 'Thử Luyện Đan Mới',
    text: 'Ngươi nảy ra ý tưởng thử luyện một loại đan dược mới từ các dược liệu tích trữ.',
    minStage: 2,
    needFlags: ['alchemy'],
    bg: BG.alchemy,
    choices: [
      {
        text: 'Mạo hiểm luyện đan phương lạ',
        check: { stat: 'ngo', dc: 9 },
        pass: { text: 'Đan thành, ánh đan vân lung linh. Ngươi bán với giá cao.', rewards: { linhThach: 700, congPhapDiem: 35 }, stats: { ngo: 1 } },
        fail: { text: 'Lò nổ tung, phòng luyện đan cháy đen.', stats: { the: -1 } },
      },
      {
        text: 'Giữ phương pháp truyền thống',
        pass: { text: 'Mẻ đan bình thường nhưng chắc chắn.', rewards: { linhThach: 250 } },
      },
    ],
  },
  {
    id: 'r_tribe_dispute',
    arc: 'rand',
    title: 'Đồng Đạo Nhờ Hỗ Trợ',
    text: 'Một đồng đạo nhờ ngươi giúp cùng đi săn một con yêu thú cấp ba. Chia đôi chiến lợi phẩm.',
    minStage: 2,
    maxStage: 4,
    choices: [
      {
        text: 'Nhận lời, cùng đi săn',
        check: { stat: 'the', dc: 8 },
        pass: { text: 'Hai người phối hợp ăn ý, săn thành công.', rewards: { linhThach: 450, congPhapDiem: 20 }, stats: { the: 1 } },
        fail: { text: 'Yêu thú mạnh hơn dự tính, cả hai đều bị thương và trắng tay.', stats: { the: -1 } },
      },
      {
        text: 'Từ chối khéo',
        pass: { text: 'Hắn thất vọng nhưng không trách.' },
      },
    ],
  },
  {
    id: 'r_retire',
    arc: 'rand',
    title: 'Ý Niệm Quy Ẩn',
    text: 'Nhìn bạn cũ lần lượt gục ngã, ngươi bất chợt thấy mệt mỏi. Phải chăng nên bỏ lại đạo đồ, về sống như một phàm nhân?',
    minAge: 40,
    minStage: 2,
    maxStage: 4,
    weight: 0.4,
    choices: [
      {
        text: 'Giải nghệ, về quê sống bình dị',
        pass: { text: 'Ngươi gác kiếm, về xóm nhỏ cũ, dựng một ngôi nhà bên núi.', die: 'e_mortal' },
      },
      {
        text: 'Tiếp tục bước, không quay đầu',
        pass: { text: 'Ngươi siết chặt tay. Đã đi tới đây thì chẳng thể dừng.', stats: { tam: 1 } },
      },
    ],
  },
  {
    id: 'r_rival',
    arc: 'rand',
    title: 'Đối Thủ Truyền Kiếp',
    text: 'Một tu sĩ có tu vi ngang ngươi thách đấu trước đám đông, nói muốn "kiểm chứng đạo của mình".',
    minStage: 3,
    choices: [
      {
        text: 'Chấp nhận thách đấu',
        check: { stat: 'the', dc: 10 },
        pass: { text: 'Ngươi thắng, danh tiếng lan rộng.', stats: { mi: 1, the: 1 }, rewards: { linhThach: 400 } },
        fail: { text: 'Ngươi thua và mất mặt trước đám đông.', stats: { mi: -1, tam: 1 } },
      },
      {
        text: 'Khéo léo từ chối',
        pass: { text: 'Hắn bị đám đông xì xào chê cười vì cố tình gây sự.', stats: { mi: 1 } },
      },
    ],
  },
  {
    id: 'r_heavenly_gift',
    arc: 'rand',
    title: 'Thiên Địa Dị Tượng',
    text: 'Một đạo ánh sáng xẹt ngang bầu trời rồi rơi xuống nơi nào đó cách đây không xa. Có lẽ là một dị bảo.',
    minStage: 4,
    choices: [
      {
        text: 'Lao tới ngay lập tức',
        check: { stat: 'co', dc: 11 },
        pass: { text: 'Ngươi tới trước các thế lực khác, thu được một món bảo vật quý.', rewards: { thienCoThach: 4, congPhapDiem: 80 }, stats: { co: 1 } },
        fail: { text: 'Đến nơi đã có mấy lão quái chờ sẵn, ngươi chỉ kịp bỏ chạy.' },
      },
      {
        text: 'Quan sát từ xa chờ kết quả',
        pass: { text: 'Ngươi lượm được ít vật phụ sau cuộc tranh đấu.', rewards: { linhThach: 600 } },
      },
    ],
  },
];
