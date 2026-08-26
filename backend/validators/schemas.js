/**
 * Pre-defined strict input schemas for API request validation
 */

const schemas = {
  // Authentication schemas
  auth: {
    register: {
      body: {
        firstName: { type: "string", required: true, min: 1, max: 50 },
        lastName: { type: "string", required: true, min: 1, max: 50 },
        email: { type: "email", required: true, max: 100 },
        phone: { type: "phone", required: true },
        password: { type: "string", required: true, min: 6, max: 128 },
        role: {
          type: "enum",
          values: ["user", "vet", "vendor", "agent", "delivery", "admin"],
          required: false,
        },
      },
    },
    login: {
      body: {
        password: { type: "string", required: true, min: 1, max: 128 },
      },
    },
    verifyEmail: {
      body: {
        email: { type: "email", required: true, max: 100 },
        otp: { type: "otp", required: true },
      },
    },
    resendOTP: {
      body: {
        email: { type: "email", required: true, max: 100 },
      },
    },
    forgotPassword: {
      body: {
        email: { type: "email", required: true, max: 100 },
      },
    },
    verifyResetOTP: {
      body: {
        email: { type: "email", required: true, max: 100 },
        otp: { type: "otp", required: true },
      },
    },
    resetPassword: {
      body: {
        email: { type: "email", required: true, max: 100 },
        otp: { type: "otp", required: true },
        newPassword: { type: "string", required: true, min: 6, max: 128 },
      },
    },
    phoneSendOtp: {
      body: {
        phone: { type: "phone", required: true },
      },
    },
    phoneVerifyOtp: {
      body: {
        phone: { type: "phone", required: true },
        otp: { type: "otp", required: true },
      },
    },
  },

  // Role Login Schemas
  roleLogin: {
    adminLogin: {
      body: {
        password: { type: "string", required: true, min: 1, max: 128 },
      },
    },
    vendorLogin: {
      body: {
        mobile: { type: "phone", required: false },
        phone: { type: "phone", required: false },
      },
    },
    agentLogin: {
      body: {
        password: { type: "string", required: false, max: 128 },
      },
    },
    deliveryLogin: {
      body: {
        emailOrPhone: { type: "string", required: true, min: 3, max: 100 },
        password: { type: "string", required: true, min: 1, max: 128 },
      },
    },
    vetLogin: {
      body: {
        phone: { type: "phone", required: true },
      },
    },
  },

  // Product Schemas
  product: {
    create: {
      body: {
        vendorId: { type: "string", required: true, min: 1, max: 100 },
        name: { type: "string", required: true, min: 1, max: 200 },
        category: { type: "string", required: true, min: 1, max: 50 },
        price: { type: "number", required: true, coerce: true, min: 0 },
        stock: { type: "number", required: true, coerce: true, min: 0 },
        description: { type: "string", required: false, max: 2000 },
      },
    },
    addReview: {
      body: {
        userId: { type: "string", required: true, min: 1, max: 100 },
        userName: { type: "string", required: true, min: 1, max: 100 },
        rating: { type: "number", required: true, coerce: true, min: 1, max: 5 },
        comment: { type: "string", required: false, max: 1000 },
      },
    },
  },

  // Order Schemas
  order: {
    create: {
      body: {
        totalAmount: { type: "number", required: true, coerce: true, min: 0 },
      },
    },
    updateStatus: {
      body: {
        status: {
          type: "enum",
          values: [
            "pending",
            "confirmed",
            "processing",
            "ready_to_pick",
            "shipped",
            "out_for_delivery",
            "delivered",
            "cancelled",
            "returned",
          ],
          required: false,
        },
        cancelReason: { type: "string", required: false, max: 500 },
        agentId: { type: "string", required: false },
      },
    },
  },

  // Pet Schemas
  pet: {
    create: {
      body: {
        name: { type: "string", required: true, min: 1, max: 50 },
      },
    },
  },

  // Appointment Schemas
  appointment: {
    create: {
      body: {
        date: { type: "string", required: true, min: 1, max: 50 },
        time: { type: "string", required: true, min: 1, max: 20 },
      },
    },
    updateStatus: {
      body: {
        status: {
          type: "enum",
          values: ["scheduled", "in-progress", "completed", "cancelled"],
          required: false,
        },
        prescription: { type: "string", required: false, max: 5000 },
        notes: { type: "string", required: false, max: 2000 },
      },
    },
  },

  // Generic Parameter Schemas
  params: {
    id: {
      params: {
        id: { type: "objectId", required: true },
      },
    },
    vendorId: {
      params: {
        vendorId: { type: "objectId", required: true },
      },
    },
    vetId: {
      params: {
        vetId: { type: "objectId", required: true },
      },
    },
    agentId: {
      params: {
        agentId: { type: "objectId", required: true },
      },
    },
  },
};

module.exports = schemas;
