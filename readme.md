Deckbuilder Adventure Game
Chào mừng bạn đến với dự án game thẻ bài phiêu lưu! Đây là một trò chơi thẻ bài chiến thuật theo lượt (turn-based deckbuilder) lấy cảm hứng từ các tựa game kinh điển như Slay the Spire. Người chơi sẽ xây dựng bộ bài của mình, chiến đấu với quái vật, thu thập di vật và đối mặt với những thử thách trên một bản đồ được tạo ngẫu nhiên.

Các tính năng chính
Bản đồ phiêu lưu ngẫu nhiên: Mỗi lần chơi là một hành trình mới với các nhánh rẽ, sự kiện và kẻ địch khác nhau.

Chiến đấu chiến thuật: Sử dụng năng lượng để chơi bài, kết hợp các lá bài tấn công, phòng thủ và kỹ năng để đánh bại kẻ thù.

Xây dựng bộ bài: Bắt đầu với một bộ bài cơ bản và thêm các lá bài mới mạnh mẽ hơn sau mỗi trận chiến thắng.

Hệ thống di vật (Relics): Thu thập các di vật mang lại hiệu ứng bị động mạnh mẽ, thay đổi lối chơi của bạn.

Các sự kiện đa dạng: Gặp gỡ các phòng nghỉ ngơi (Rest Site) để hồi máu hoặc nâng cấp bài, và các cửa hàng (Shop) để mua bán.

Giao diện tùy biến: Cho phép người chơi thay đổi hình nền chiến đấu để có trải nghiệm mới mẻ.

Hành trình phát triển & Tái cấu trúc
Dự án này đã trải qua một quá trình tái cấu trúc và nâng cấp lớn để chuyển từ một bản prototype sang một nền tảng vững chắc hơn.

1. Trạng thái ban đầu
Kiến trúc "God Object": Toàn bộ logic của game (trạng thái, xử lý chiến đấu, bản đồ, UI) được đặt trong một component Vue duy nhất (app.js). Điều này gây khó khăn cho việc bảo trì, mở rộng và gỡ lỗi.

Giao diện cơ bản: Giao diện chiến đấu ban đầu khá đơn giản, thiếu tính thẩm mỹ và các yếu tố UX quan trọng.

Lỗi tiềm ẩn: Tồn tại các lỗi logic và hiệu suất nghiêm trọng (ví dụ: SoundManager tạo AudioContext liên tục).

2. Tái cấu trúc kiến trúc (Refactoring)
Để giải quyết các vấn đề trên, chúng ta đã áp dụng nguyên tắc Phân tách các mối quan tâm (Separation of Concerns) và chuyển sang kiến trúc module hóa:

store.js: Trở thành "bộ não" của ứng dụng, là nguồn chân lý duy nhất (Single Source of Truth) quản lý toàn bộ trạng thái động của game bằng Vue.reactive.

gameData.js: Tập trung toàn bộ dữ liệu tĩnh (thông tin lá bài, kẻ địch, di vật) vào một nơi, giúp logic trở nên sạch sẽ.

Thư mục services/: Logic nghiệp vụ được chia thành các module chuyên biệt:

combatManager.js: Xử lý toàn bộ logic chiến đấu phức tạp.

mapManager.js: Chịu trách nhiệm tạo và quản lý bản đồ.

persistence.js: Gói gọn logic lưu và tải game.

soundManager.js: Quản lý âm thanh.

utility.js: Chứa các hàm tiện ích chung.

app.js: Giờ đây đóng vai trò là điều phối viên (orchestrator), kết nối store và các services lại với nhau và cung cấp chúng cho giao diện.

3. Nâng cấp UI/UX
Thiết kế lại màn hình chiến đấu: Bố cục được sắp xếp lại hoàn toàn để tối ưu không gian, dễ nhìn hơn và mang lại cảm giác chuyên nghiệp.

Thêm hình ảnh nghệ thuật: Tích hợp hình ảnh cho các lá bài và kẻ địch, làm cho thế giới game trở nên sống động.

Tùy biến hình nền: Thêm tính năng cho phép người chơi chọn hình nền chiến đấu yêu thích.

Cải thiện tương tác với lá bài:

Hiệu ứng :hover được sửa lại để lá bài được đưa lên trên và xoay thẳng, giúp người chơi dễ dàng đọc nội dung.

Thêm nút "Info" và cửa sổ xem chi tiết lá bài, cung cấp trải nghiệm người dùng tốt hơn.

4. Sửa lỗi & Cải thiện Logic
Lỗi Battle Trance: Đã sửa lỗi logic khiến hiệu ứng "cấm rút bài" trở thành vĩnh viễn. Đồng thời, nâng cấp hệ thống hiệu ứng để các trạng thái như Vulnerable, Weak có thể tự hết hạn sau một số lượt nhất định.

Lỗi Refresh giữa trận: Đã khắc phục lỗi cho phép người chơi chiến thắng ngay lập tức bằng cách refresh trang giữa trận. Game giờ đây sẽ không lưu trạng thái khi đang chiến đấu, đảm bảo file save luôn hợp lệ.

Tối ưu hiệu suất SoundManager: Đã sửa lỗi nghiêm trọng về hiệu suất bằng cách chỉ khởi tạo AudioContext một lần duy nhất.

Hướng dẫn chạy dự án
Do dự án sử dụng JavaScript Modules (import/export), bạn không thể mở file index.html trực tiếp bằng trình duyệt qua giao thức file://. Bạn cần chạy một máy chủ web cục bộ.

Cách 1: Dùng Live Server (VS Code)
Cài đặt tiện ích Live Server từ Marketplace của VS Code.

Mở thư mục dự án trong VS Code.

Nhấn vào nút "Go Live" ở góc dưới cùng bên phải.

Cách 2: Dùng Python
Mở Terminal hoặc Command Prompt.

Di chuyển đến thư mục gốc của dự án.

Chạy lệnh: python3 -m http.server (hoặc python -m SimpleHTTPServer cho Python 2).

Mở trình duyệt và truy cập http://localhost:8000.

Các hướng phát triển trong tương lai
Thêm nhiều lá bài, kẻ địch, di vật và sự kiện hơn.

Xây dựng hệ thống nhân vật với các bộ bài khởi đầu khác nhau.

Thêm các hiệu ứng hình ảnh và âm thanh tinh xảo hơn cho các hành động trong game.

Xây dựng các tầng (Act) với các con trùm khác nhau.