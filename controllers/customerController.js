
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataFile = path.join(__dirname, "../data/customers.json");

// Read customers
const readCustomers = async () => {
  const data = await fs.readFile(dataFile, "utf-8");
  return JSON.parse(data);
};

// Save customers
const saveCustomers = async (customers) => {
  await fs.writeFile(
    dataFile,
    JSON.stringify(customers, null, 2)
  );
};

// GET ALL CUSTOMERS
export const getCustomers = async (req, res) => {
  try {
    let customers = await readCustomers();

    const { search, status, customerType, city, page = 1, limit = 100 } = req.query;

    if (search) {
      const term = search.toLowerCase();

      customers = customers.filter(c =>
        [c.name, c.email, c.phone, c.company]
          .some(value => value?.toLowerCase().includes(term))
      );
    }

    if (status) {
      customers = customers.filter(c => c.status === status);
    }

    if (customerType) {
      customers = customers.filter(c => c.customerType === customerType);
    }

    if (city) {
      customers = customers.filter(
        c => c.city?.toLowerCase() === city.toLowerCase()
      );
    }

    const total = customers.length;
    const currentPage = Math.max(1, parseInt(page) || 1);
    const pageLimit = Math.min(500, Math.max(1, parseInt(limit) || 100));

    const startIndex = (currentPage - 1) * pageLimit;

    const paginatedCustomers = customers.slice(
      startIndex,
      startIndex + pageLimit
    );

    res.json({
      success: true,
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
      data: paginatedCustomers
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET SINGLE CUSTOMER
export const getCustomerById = async (req, res) => {
  try {
    const customers = await readCustomers();

    const customer = customers.find(
      c => c.id === req.params.id
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    res.json({
      success: true,
      data: customer
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// CREATE CUSTOMER
export const createCustomer = async (req, res) => {
  try {
    const customers = await readCustomers();

    const {
      name,
      email,
      phone,
      company,
      address,
      city,
      customerType,
      status,
      notes
    } = req.body;

    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone are required"
      });
    }

    if (
      email &&
      customers.some(
        c => c.email?.toLowerCase() === email.toLowerCase()
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "Email already exists"
      });
    }

    const phoneExists = customers.some(
      c => c.phone === phone
    );

    if (phoneExists) {
      return res.status(409).json({
        success: false,
        message: "Phone number already exists"
      });
    }

    const now = new Date().toISOString();

    const newCustomer = {
      id: `CUS-${Date.now()}`,
      name,
      email: email || "",
      phone,
      company: company || "",
      address: address || "",
      city: city || "",
      customerType: customerType || "Individual",
      status: status || "Active",
      notes: notes || "",
      createdAt: now,
      updatedAt: now
    };

    customers.push(newCustomer);

    await saveCustomers(customers);

    res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: newCustomer
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// UPDATE CUSTOMER
export const updateCustomer = async (req, res) => {
  try {
    const customers = await readCustomers();

    const index = customers.findIndex(
      c => c.id === req.params.id
    );

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "company",
      "address",
      "city",
      "customerType",
      "status",
      "notes"
    ];

    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) =>
        allowedFields.includes(key)
      )
    );

    if ("name" in updates && !String(updates.name).trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer name cannot be empty"
      });
    }

    if ("phone" in updates && !String(updates.phone).trim()) {
      return res.status(400).json({
        success: false,
        message: "Phone number cannot be empty"
      });
    }

    if (updates.email) {
      updates.email = updates.email.trim();
    }

    if (updates.phone) {
      updates.phone = updates.phone.trim();
    }

    const duplicateEmail = customers.some(
      c => c.id !== req.params.id &&
      updates.email &&
      c.email?.toLowerCase() === updates.email.toLowerCase()
    );

    if (duplicateEmail) {
      return res.status(409).json({
        success: false,
        message: "Email already exists"
      });
    }

    const duplicatePhone = customers.some(
      c => c.id !== req.params.id &&
      updates.phone &&
      c.phone === updates.phone
    );

    if (duplicatePhone) {
      return res.status(409).json({
        success: false,
        message: "Phone number already exists"
      });
    }

    const updatedCustomer = {
      ...customers[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    customers[index] = updatedCustomer;

    await saveCustomers(customers);

    res.json({
      success: true,
      message: "Customer updated successfully",
      data: updatedCustomer
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// DELETE CUSTOMER
export const deleteCustomer = async (req, res) => {
  try {
    const customers = await readCustomers();

    const filteredCustomers = customers.filter(
      c => c.id !== req.params.id
    );

    if (filteredCustomers.length === customers.length) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    await saveCustomers(filteredCustomers);

    res.json({
      success: true,
      message: "Customer deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// CUSTOMER STATISTICS
export const getCustomerStats = async (req, res) => {
  try {
    const customers = await readCustomers();

    res.json({
      success: true,
      data: {
        totalCustomers: customers.length,
        activeCustomers: customers.filter(
          c => c.status === "Active"
        ).length,
        inactiveCustomers: customers.filter(
          c => c.status === "Inactive"
        ).length,
        businessCustomers: customers.filter(
          c => c.customerType === "Business"
        ).length,
        individualCustomers: customers.filter(
          c => c.customerType === "Individual"
        ).length
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
