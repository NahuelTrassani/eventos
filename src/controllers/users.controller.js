import * as usersService from "../services/users.service.js";

export const getAllUsers = async (req, res) => {
  const users = await usersService.getAllUsers();
  res.status(200).json({ status: "success", payload: users });
};
