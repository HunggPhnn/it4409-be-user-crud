const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

// Kết nối MongoDB
mongoose.connect("mongodb://lamdb:it4409-2026A@ac-xkinmm3-shard-00-00.jpbdhon.mongodb.net:27017,ac-xkinmm3-shard-00-01.jpbdhon.mongodb.net:27017,ac-xkinmm3-shard-00-02.jpbdhon.mongodb.net:27017/it4409-db?ssl=true&replicaSet=atlas-12xdrq-shard-0&authSource=admin&appName=Cluster0")
  .then(() => console.log("Kết nối MongoDB Atlas thành công!"))
  .catch((err) => console.error("Lỗi kết nối MongoDB:", err));

const UserSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Tên không được để trống'],
    minlength: [2, 'Tên phải có ít nhất 2 ký tự']
  },
  age: { 
    type: Number, 
    required: [true, 'Tuổi không được để trống'],
    min: [0, 'Tuổi phải >= 0']
  },
  email: { 
    type: String, 
    required: [true, 'Email không được để trống'],
    match: [/^\S+@\S+\.\S+$/, 'Email không hợp lệ'],
    unique: true // Bắt buộc duy nhất để kiểm tra trùng lặp
  },
  address: { type: String }
});

const User = mongoose.model("User", UserSchema);

// --- HÀM XỬ LÝ LỖI TIẾNG VIỆT ---
function handleMongoError(err) {
  // Lỗi trùng lặp dữ liệu (Email đã tồn tại)
  if (err.code === 11000) {
    return "Email đã tồn tại. Vui lòng sử dụng email khác.";
  }
  // Lỗi mất kết nối cơ sở dữ liệu hoặc timeout
  if (err.name === 'MongooseServerSelectionError' || err.message.includes('buffering timed out')) {
    return "Không kết nối được Cơ sở dữ liệu.";
  }
  return err.message;
}

// 1. GET - Lấy danh sách
app.get("/api/users", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || "";
    const filter = search ? {
      $or: [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { address: { $regex: search, $options: "i" } }
      ]
    } : {};

    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(filter).skip(skip).limit(limit),
      User.countDocuments(filter)
    ]);

    res.json({ page, limit, total, totalPages: Math.ceil(total / limit), data: users });
  } catch (err) {
    res.status(500).json({ error: handleMongoError(err) });
  }
});

// 2. POST - Tạo mới
app.post("/api/users", async (req, res) => {
  try {
    console.log("POST /api/users - Body:", req.body);
    const newUser = await User.create(req.body);
    console.log("Tạo user thành công:", newUser);
    res.status(201).json({ message: "Tạo người dùng thành công", data: newUser });
  } catch (err) {
    console.error("Lỗi POST:", err.code, err.message);
    const errorMsg = handleMongoError(err);
    console.log("Trả về lỗi:", errorMsg);
    res.status(400).json({ error: errorMsg });
  }
});

// 3. PUT - Cập nhật
app.put("/api/users/:id", async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updatedUser) return res.status(404).json({ error: "Không tìm thấy người dùng" });
    res.json({ message: "Cập nhật người dùng thành công", data: updatedUser });
  } catch (err) {
    res.status(400).json({ error: handleMongoError(err) });
  }
});

// 4. DELETE - Xóa
app.delete("/api/users/:id", async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) return res.status(404).json({ error: "Không tìm thấy người dùng" });
    res.json({ message: "Xóa người dùng thành công" });
  } catch (err) {
    res.status(400).json({ error: handleMongoError(err) });
  }
});

app.listen(3001, () => console.log("Server running on http://localhost:3001"));