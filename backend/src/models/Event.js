import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: [true, 'Event code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      minlength: [2, 'Event name must be at least 2 characters'],
      maxlength: [150, 'Event name cannot exceed 150 characters'],
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
      minlength: [2, 'Venue must be at least 2 characters'],
      maxlength: [150, 'Venue cannot exceed 150 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      minlength: [2, 'Category must be at least 2 characters'],
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    dateTime: {
      type: Date,
      required: [true, 'Event date and time are required'],
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 1,
        message: 'Ticket price (paise) must be a positive integer',
      },
    },
    seatsAvailable: {
      type: Number,
      required: [true, 'Available seats is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 0,
        message: 'Available seats must be a non-negative integer',
      },
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ dateTime: 1 });
eventSchema.index({ category: 1, dateTime: 1 });
eventSchema.index({ ticketPrice: 1, dateTime: 1 });
eventSchema.index({ name: 1 });
eventSchema.index({ venue: 1 });

const Event = mongoose.model('Event', eventSchema);

export default Event;
