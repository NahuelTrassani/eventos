import User from "../models/User.js";

class UserDao {
  static async createUser(userData) {
    const newUser = new User(userData);
    await newUser.save();
    return newUser;
  }

  static async findByEmail(email) {
    const user = await User.findOne({ email });
    return user;
  }

  static async getAllUsers() {
    const users = await User.find().select("-password");
    return users;
  }
}

export default UserDao;
