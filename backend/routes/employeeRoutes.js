const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Employee = require('../models/Employee');
const verifyToken = require('../middleware/authMiddleware');

const uploadsDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// Escape user input before passing into RegExp
const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Delete file safely only if it lives inside uploadsDir
const removeUploadedFile = (profilePicturePath) => {
    if (!profilePicturePath || !profilePicturePath.startsWith('/uploads/')) return;
    const filename = path.basename(profilePicturePath);
    const fullPath = path.resolve(uploadsDir, filename);
    if (fullPath.startsWith(uploadsDir + path.sep) && fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
    }
};

// only let these fields through from the request body (stops someone sending a "user" field)
const allowedFields = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];
const pickFields = (body = {}) => {
    const picked = {};
    allowedFields.forEach((field) => {
        if (body[field] !== undefined) picked[field] = body[field];
    });
    return picked;
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExts.includes(ext) && allowedMimes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        const err = new Error('Only JPG, JPEG, PNG, and WEBP images are allowed');
        err.statusCode = 400;
        cb(err, false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 2 * 1024 * 1024 } // 2 MB max
});

const handleUpload = (req, res, next) => {
    upload.single('profile_picture')(req, res, (err) => {
        if (!err) return next();
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: 'Profile picture must be 2 MB or smaller' });
        }
        return res.status(err.statusCode || 400).json({ message: err.message });
    });
};

router.use(verifyToken);

// 8. Search employees by department and/or position (must come before /:eid)
router.get('/employees/search', async (req, res) => {
    try {
        const { department, position } = req.query;

        if (
            (department !== undefined && typeof department !== 'string') ||
            (position !== undefined && typeof position !== 'string')
        ) {
            return res.status(400).json({ message: 'Invalid search query parameters' });
        }

        const filter = { user: req.user.id };
        if (department && department.trim()) {
            filter.department = { $regex: escapeRegex(department.trim()), $options: 'i' };
        }
        if (position && position.trim()) {
            filter.position = { $regex: escapeRegex(position.trim()), $options: 'i' };
        }

        const employees = await Employee.find(filter);
        return res.status(200).json(employees);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

// 3. Get all employees owned by authenticated user
router.get('/employees', async (req, res) => {
    try {
        const employees = await Employee.find({ user: req.user.id });
        return res.status(200).json(employees);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

// 4. Create employee (with optional profile_picture)
router.post('/employees', handleUpload, async (req, res) => {
    try {
        const payload = {
            ...pickFields(req.body),
            user: req.user.id
        };
        if (req.file) {
            payload.profile_picture = `/uploads/${req.file.filename}`;
        }

        const employee = new Employee(payload);
        const savedEmployee = await employee.save();
        return res.status(201).json({
            message: 'Employee created successfully.',
            employee: savedEmployee
        });
    } catch (error) {
        if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
        if (error.code === 11000) {
            return res.status(409).json({ message: 'An employee with that email already exists' });
        }
        return res.status(400).json({ message: error.message });
    }
});

// 5. Get single employee by ID
router.get('/employees/:eid', async (req, res) => {
    try {
        const employee = await Employee.findOne({ _id: req.params.eid, user: req.user.id });
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found or unauthorized' });
        }
        return res.status(200).json(employee);
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

// 6. Update employee by ID (with optional profile_picture replacement)
router.put('/employees/:eid', handleUpload, async (req, res) => {
    try {
        const existing = await Employee.findOne({ _id: req.params.eid, user: req.user.id });
        if (!existing) {
            if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
            return res.status(404).json({ message: 'Employee not found or unauthorized' });
        }

        const updates = pickFields(req.body);
        if (req.file) {
            updates.profile_picture = `/uploads/${req.file.filename}`;
        }

        const updatedEmployee = await Employee.findOneAndUpdate(
            { _id: req.params.eid, user: req.user.id },
            updates,
            { new: true, runValidators: true }
        );

        if (req.file && existing.profile_picture) {
            removeUploadedFile(existing.profile_picture);
        }

        return res.status(200).json({
            message: 'Employee updated successfully.',
            updatedEmployee
        });
    } catch (error) {
        if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
        if (error.code === 11000) {
            return res.status(409).json({ message: 'An employee with that email already exists' });
        }
        return res.status(400).json({ message: error.message });
    }
});

// 7. Delete employee by query param (?eid=xxx) and clean up picture file
router.delete('/employees', async (req, res) => {
    try {
        const { eid } = req.query;
        if (!eid) {
            return res.status(400).json({ message: 'eid query parameter is required' });
        }

        const deletedEmployee = await Employee.findOneAndDelete({ _id: eid, user: req.user.id });
        if (!deletedEmployee) {
            return res.status(404).json({ message: 'Employee not found or unauthorized' });
        }

        removeUploadedFile(deletedEmployee.profile_picture);
        return res.status(204).send();
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

module.exports = router;