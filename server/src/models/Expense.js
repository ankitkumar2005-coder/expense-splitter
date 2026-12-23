import mongoose from 'mongoose';

const splitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountInPaise: {
      type: Number,
      required: true,
      validate: {
        validator: (n) => Number.isInteger(n) && n >= 0,
        message: 'split amountInPaise must be a non-negative integer',
      },
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group is required'],
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'paidBy is required'],
    },
    amountInPaise: {
      type: Number,
      required: [true, 'amountInPaise is required'],
      validate: {
        validator: (n) => Number.isInteger(n) && n >= 0,
        message: 'amountInPaise must be a non-negative integer',
      },
    },
    splits: {
      type: [splitSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'An expense must have at least one split',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'Description must be at most 200 characters'],
    },
  },
  { timestamps: true }
);

expenseSchema.pre('validate', function () {
  if (Array.isArray(this.splits) && this.splits.length > 0) {
    const sum = this.splits.reduce((acc, s) => acc + s.amountInPaise, 0);
    if (sum !== this.amountInPaise) {
      this.invalidate(
        'amountInPaise',
        `Sum of split amounts (${sum}) must equal amountInPaise (${this.amountInPaise})`
      );
    }
  }
});

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
