# Deckbuilder Adventure Game

Chào mừng bạn đến với dự án game thẻ bài phiêu lưu! Đây là một trò chơi thẻ bài chiến thuật theo lượt (turn-based deckbuilder) lấy cảm hứng từ các tựa game kinh điển như **Slay the Spire**. Người chơi sẽ xây dựng bộ bài của mình, chiến đấu với quái vật, thu thập di vật và đối mặt với những thử thách trên một bản đồ được tạo ngẫu nhiên.

## Các tính năng chính

- **Bản đồ phiêu lưu ngẫu nhiên**: Mỗi lần chơi là một hành trình mới với các nhánh rẽ, sự kiện và kẻ địch khác nhau.

- **Chiến đấu chiến thuật**: Sử dụng năng lượng để chơi bài, kết hợp các lá bài tấn công, phòng thủ và kỹ năng để đánh bại kẻ thù.

- **Xây dựng bộ bài**: Bắt đầu với một bộ bài cơ bản và thêm các lá bài mới mạnh mẽ hơn sau mỗi trận chiến thắng.

- **Hệ thống di vật (Relics)**: Thu thập các di vật mang lại hiệu ứng bị động mạnh mẽ, thay đổi lối chơi của bạn.

- **Các sự kiện đa dạng**: Gặp gỡ các phòng nghỉ ngơi (Rest Site) để hồi máu hoặc nâng cấp bài, và các cửa hàng (Shop) để mua bán.

- **Giao diện tùy biến**: Cho phép người chơi thay đổi hình nền chiến đấu để có trải nghiệm mới mẻ.

## Hành trình phát triển & Tái cấu trúc

Dự án này đã trải qua một quá trình tái cấu trúc và nâng cấp lớn để chuyển từ một bản prototype sang một nền tảng vững chắc hơn.

### 1. Trạng thái ban đầu

- **Kiến trúc "God Object"**: Toàn bộ logic của game (trạng thái, xử lý chiến đấu, bản đồ, UI) được đặt trong một component Vue duy nhất (`app.js`). Điều này gây khó khăn cho việc bảo trì, mở rộng và gỡ lỗi.

- **Giao diện cơ bản**: Giao diện chiến đấu ban đầu khá đơn giản, thiếu tính thẩm mỹ và các yếu tố UX quan trọng.

- **Lỗi tiềm ẩn**: Tồn tại các lỗi logic và hiệu suất nghiêm trọng (ví dụ: SoundManager tạo AudioContext liên tục).

### 2. Tái cấu trúc kiến trúc (Refactoring)

Để giải quyết các vấn đề trên, chúng ta đã áp dụng nguyên tắc **Phân tách các mối quan tâm** (Separation of Concerns) và chuyển sang kiến trúc module hóa:

- **`store.js`**: Trở thành "bộ não" của ứng dụng, là nguồn chân lý duy nhất (Single Source of Truth) quản lý toàn bộ trạng thái động của game bằng `Vue.reactive`.

- **`gameData.js`**: Tập trung toàn bộ dữ liệu tĩnh (thông tin lá bài, kẻ địch, di vật) vào một nơi, giúp logic trở nên sạch sẽ.

- **Thư mục `services/`**: Logic nghiệp vụ được chia thành các module chuyên biệt:
  - `combatManager.js`: Xử lý toàn bộ logic chiến đấu phức tạp.
  - `mapManager.js`: Chịu trách nhiệm tạo và quản lý bản đồ.
  - `persistence.js`: Gói gọn logic lưu và tải game.
  - `soundManager.js`: Quản lý âm thanh.
  - `utility.js`: Chứa các hàm tiện ích chung.

- **`app.js`**: Giờ đây đóng vai trò là điều phối viên (orchestrator), kết nối store và các services lại với nhau và cung cấp chúng cho giao diện.

### 3. Nâng cấp UI/UX

- **Thiết kế lại màn hình chiến đấu**: Bố cục được sắp xếp lại hoàn toàn để tối ưu không gian, dễ nhìn hơn và mang lại cảm giác chuyên nghiệp.

- **Thêm hình ảnh nghệ thuật**: Tích hợp hình ảnh cho các lá bài và kẻ địch, làm cho thế giới game trở nên sống động.

- **Tùy biến hình nền**: Thêm tính năng cho phép người chơi chọn hình nền chiến đấu yêu thích.

- **Cải thiện tương tác với lá bài**:
  - Hiệu ứng `:hover` được sửa lại để lá bài được đưa lên trên và xoay thẳng, giúp người chơi dễ dàng đọc nội dung.
  - Thêm nút "Info" và cửa sổ xem chi tiết lá bài, cung cấp trải nghiệm người dùng tốt hơn.

### 4. Sửa lỗi & Cải thiện Logic

- **Lỗi Battle Trance**: Đã sửa lỗi logic khiến hiệu ứng "cấm rút bài" trở thành vĩnh viễn. Đồng thời, nâng cấp hệ thống hiệu ứng để các trạng thái như Vulnerable, Weak có thể tự hết hạn sau một số lượt nhất định.

- **Lỗi Refresh giữa trận**: Đã khắc phục lỗi cho phép người chơi chiến thắng ngay lập tức bằng cách refresh trang giữa trận. Game giờ đây sẽ không lưu trạng thái khi đang chiến đấu, đảm bảo file save luôn hợp lệ.

- **Tối ưu hiệu suất SoundManager**: Đã sửa lỗi nghiêm trọng về hiệu suất bằng cách chỉ khởi tạo AudioContext một lần duy nhất.

## Hướng dẫn chạy dự án

Do dự án sử dụng JavaScript Modules (import/export), bạn không thể mở file `index.html` trực tiếp bằng trình duyệt qua giao thức `file://`. Bạn cần chạy một máy chủ web cục bộ.

### Cách 1: Dùng Live Server (VS Code)

1. Cài đặt tiện ích **Live Server** từ Marketplace của VS Code.
2. Mở thư mục dự án trong VS Code.
3. Nhấn vào nút "Go Live" ở góc dưới cùng bên phải.

### Cách 2: Dùng Python

1. Mở Terminal hoặc Command Prompt.
2. Di chuyển đến thư mục gốc của dự án.
3. Chạy lệnh: `python3 -m http.server` (hoặc `python -m SimpleHTTPServer` cho Python 2).
4. Mở trình duyệt và truy cập `http://localhost:8000`.

## Lộ trình phát triển

Đây là kế hoạch chi tiết để phát triển các tính năng tiếp theo cho game, được sắp xếp theo thứ tự ưu tiên.

### Giai đoạn 1: Mở rộng nội dung ✅ (Đã hoàn thành)

**Mục tiêu**: Tăng chiều sâu và giá trị chơi lại bằng cách thêm sự đa dạng vào gameplay cốt lõi.

**Kết quả**: Đã thêm 10 lá bài, 4 kẻ địch và 4 di vật mới. Bổ sung sự kiện "Bí ẩn" (?) vào bản đồ.

### Giai đoạn 2: Xây dựng tiến trình có cấu trúc ✅ (Đã hoàn thành)

**Mục tiêu**: Tạo ra cảm giác phiêu lưu có mục tiêu rõ ràng và tiến trình dài hạn.

**Các bước thực hiện**:

- **Thiết kế Tầng (Act)**: Cấu trúc game thành các Tầng, mỗi Tầng có một bộ quái vật, sự kiện và không khí riêng. Bắt đầu với Tầng 1.

- **Tạo Trùm (Boss) mới**: Thiết kế và triển khai một con Trùm mới cho cuối Tầng 1.

- **Cập nhật logic bản đồ**: Chỉnh sửa `mapManager.js` để tạo bản đồ theo Tầng và đảm bảo Trùm luôn xuất hiện ở cuối.

- **Thêm phần thưởng Tinh anh**: Người chơi sẽ nhận được một di vật ngẫu nhiên sau khi đánh bại kẻ địch Tinh anh.

### Giai đoạn 3: Hệ thống nhân vật 🔄 (Đang thực hiện)

**Mục tiêu**: Cung cấp các lối chơi hoàn toàn khác nhau, tăng mạnh giá trị chơi lại.

**Các bước thực hiện**:

- **Thiết kế nhân vật mới**: Lên ý tưởng cho 2 nhân vật mới với chủ đề và lối chơi riêng (ví dụ: Sát thủ tập trung vào độc và bài 0-cost, Robot tập trung vào các quả cầu năng lượng).

- **Tạo bộ bài & di vật khởi đầu**: Xây dựng bộ bài và di vật khởi đầu riêng cho mỗi nhân vật.

- **Thêm màn hình chọn nhân vật**: Tạo giao diện cho phép người chơi chọn nhân vật khi bắt đầu một lượt chơi mới.

- **Cập nhật logic game**: Điều chỉnh logic khởi tạo game để tải đúng dữ liệu dựa trên nhân vật đã chọn.

### Giai đoạn 4: Hoàn thiện & Đánh bóng 📋 (Kế hoạch)

**Mục tiêu**: Nâng cao trải nghiệm nghe-nhìn và cảm giác khi chơi.

**Các bước thực hiện**:

- **Thêm hiệu ứng hình ảnh (VFX)**: Tạo các hiệu ứng đặc biệt cho các lá bài quan trọng, các trạng thái (như trúng độc, bị choáng) và khi kẻ địch bị tiêu diệt.

- **Thêm hiệu ứng âm thanh (SFX)**: Bổ sung các âm thanh riêng biệt cho từng loại hành động (đỡ đòn, tấn công chí mạng, sử dụng vật phẩm) để tăng sự phản hồi.

- **Cải thiện Animation**: Làm mượt các animation hiện có và thêm các animation mới cho nhân vật và kẻ địch.

Notes:
🎮 Những cải tiến thú vị có thể thêm vào game:
1. Hệ thống Combo & Synergy nâng cao
Combo Cards: Thêm các lá bài có hiệu ứng đặc biệt khi chơi cùng nhau
Chain Effects: Lá bài kích hoạt hiệu ứng của lá bài khác
Elemental System: Thêm hệ thống nguyên tố (Fire, Ice, Lightning) với tương tác
2. Mechanics mới cho gameplay
Overload System: Lá bài mạnh nhưng có side effect
Momentum: Càng chơi nhiều bài cùng loại trong lượt, càng mạnh
Ritual Cards: Lá bài yêu cầu "sacrifice" để có hiệu ứng lớn
Transform Cards: Lá bài thay đổi thành lá khác sau khi dùng
3. Hệ thống Artifacts & Equipment
Weapon System: Vũ khí có thể nâng cấp, ảnh hưởng đến damage
Armor Pieces: Giáp có passive effects khác nhau
Consumable Items: Potion, scroll có thể dùng trong combat
4. Dynamic Events & Choices
Branching Events: Sự kiện có nhiều lựa chọn với hậu quả khác nhau
Curse System: Lá bài "nguyền rủa" làm deck yếu đi
Blessing System: Buff tạm thời cho cả run
NPC Encounters: Gặp các nhân vật có thể trade, quest
5. Advanced Combat Features
Environmental Hazards: Bẫy, lửa, độc trong combat
Multi-phase Bosses: Boss thay đổi pattern theo HP
Minion Summoning: Hệ thống triệu hồi phức tạp hơn
Positioning System: Vị trí ảnh hưởng đến damage/effects
6. Meta-progression
Unlock System: Mở khóa card/character mới qua achievements
Daily Challenges: Thử thách hàng ngày với rule đặc biệt
Leaderboards: Bảng xếp hạng theo score/time
Collection Book: Track các card/relic đã thu thập
7. Visual & Audio Enhancements
Particle Effects: Hiệu ứng khi chơi bài, nhận damage
Screen Shake: Feedback khi có damage lớn
Dynamic Music: Nhạc thay đổi theo tình huống combat
Card Animations: Animation khi hover, play, discard
8. Quality of Life Features
Deck Statistics: Xem thống kê về deck (avg cost, type distribution)
Combat Log: Lịch sử các action trong combat
Undo Last Action: Cho phép undo trong một số trường hợp
Auto-save Multiple Slots: Nhiều slot save game
