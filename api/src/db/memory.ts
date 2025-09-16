// In-memory database for development
class MemoryDatabase {
  private users: Map<string, any> = new Map();
  private avatars: Map<string, any> = new Map();
  private nextId = 1;

  generateId(): string {
    return (this.nextId++).toString();
  }

  // Users
  createUser(userData: any): any {
    const id = this.generateId();
    const user = {
      _id: id,
      id,
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  findUserByEmail(email: string): any | null {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return null;
  }

  findUserById(id: string): any | null {
    return this.users.get(id) || null;
  }

  updateUser(id: string, updates: any): any | null {
    const user = this.users.get(id);
    if (!user) return null;
    
    Object.assign(user, updates, { updatedAt: new Date() });
    this.users.set(id, user);
    return user;
  }

  // Avatars
  createAvatar(avatarData: any): any {
    const id = this.generateId();
    const avatar = {
      _id: id,
      id,
      ...avatarData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.avatars.set(id, avatar);

    // If this avatar is active, deactivate others for this user
    if (avatar.isActive) {
      for (const [otherId, otherAvatar] of this.avatars.entries()) {
        if (otherAvatar.userId === avatar.userId && otherId !== id) {
          otherAvatar.isActive = false;
        }
      }
    }

    return avatar;
  }

  findAvatarsByUserId(userId: string): any[] {
    const avatars = [];
    for (const avatar of this.avatars.values()) {
      if (avatar.userId === userId) {
        avatars.push(avatar);
      }
    }
    return avatars.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  findActiveAvatarByUserId(userId: string): any | null {
    for (const avatar of this.avatars.values()) {
      if (avatar.userId === userId && avatar.isActive) {
        return avatar;
      }
    }
    return null;
  }

  findAvatarById(id: string): any | null {
    return this.avatars.get(id) || null;
  }

  updateAvatar(id: string, updates: any): any | null {
    const avatar = this.avatars.get(id);
    if (!avatar) return null;
    
    Object.assign(avatar, updates, { updatedAt: new Date() });
    this.avatars.set(id, avatar);

    // If setting as active, deactivate others
    if (updates.isActive) {
      for (const [otherId, otherAvatar] of this.avatars.entries()) {
        if (otherAvatar.userId === avatar.userId && otherId !== id) {
          otherAvatar.isActive = false;
        }
      }
    }

    return avatar;
  }

  deleteAvatar(id: string): boolean {
    return this.avatars.delete(id);
  }

  // Count methods
  countUserAvatars(userId: string): number {
    let count = 0;
    for (const avatar of this.avatars.values()) {
      if (avatar.userId === userId) {
        count++;
      }
    }
    return count;
  }

  // Clear all data (for testing)
  clear(): void {
    this.users.clear();
    this.avatars.clear();
    this.nextId = 1;
  }
}

export const memoryDb = new MemoryDatabase();

// Mock Mongoose-like interface
export const createMockModel = (db: MemoryDatabase, type: string) => {
  const mockMethods = {
    save: function() {
      if (type === 'User') {
        if (this._id) {
          return db.updateUser(this._id, this);
        } else {
          return db.createUser(this);
        }
      } else if (type === 'Avatar') {
        if (this._id) {
          return db.updateAvatar(this._id, this);
        } else {
          return db.createAvatar(this);
        }
      }
    },
    toJSON: function() {
      const obj = { ...this };
      delete obj.password;
      return obj;
    },
    comparePassword: async function(candidatePassword: string) {
      const bcrypt = require('bcryptjs');
      return bcrypt.compare(candidatePassword, this.password);
    }
  };

  return {
    findOne: (query: any) => {
      if (type === 'User') {
        if (query.email) {
          const user = db.findUserByEmail(query.email);
          return user ? { ...user, ...mockMethods } : null;
        }
        if (query._id) {
          const user = db.findUserById(query._id);
          return user ? { ...user, ...mockMethods } : null;
        }
      } else if (type === 'Avatar') {
        if (query.userId && query.isActive) {
          const avatar = db.findActiveAvatarByUserId(query.userId);
          return avatar ? { ...avatar, ...mockMethods } : null;
        }
        if (query._id) {
          const avatar = db.findAvatarById(query._id);
          return avatar ? { ...avatar, ...mockMethods } : null;
        }
      }
      return null;
    },
    find: (query: any) => {
      if (type === 'Avatar' && query.userId) {
        return db.findAvatarsByUserId(query.userId).map(avatar => ({ ...avatar, ...mockMethods }));
      }
      return [];
    },
    countDocuments: (query: any) => {
      if (type === 'Avatar' && query.userId) {
        return db.countUserAvatars(query.userId);
      }
      return 0;
    },
    updateMany: (query: any, update: any) => {
      // Mock implementation
      return Promise.resolve({ modifiedCount: 0 });
    },
    deleteOne: (query: any) => {
      if (type === 'Avatar' && query._id) {
        return { deletedCount: db.deleteAvatar(query._id) ? 1 : 0 };
      }
      return { deletedCount: 0 };
    }
  };
};

// Mock the specific models
export const MockUser = createMockModel(memoryDb, 'User');
export const MockAvatar = createMockModel(memoryDb, 'Avatar');