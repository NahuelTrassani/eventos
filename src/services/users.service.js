import userRepository from "../repositories/users.repository.js";

export const getAllUsers = async () => {
  return userRepository.getAllUsers();
};
