const Razorpay = require('razorpay');
const crypto = require('crypto');

class PaymentService {
    constructor() {
        this.razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET
        });
    }

    // Create Razorpay order
    async createOrder(amount, currency = 'INR', receipt) {
        try {
            const options = {
                amount: amount * 100, // Convert to paise
                currency,
                receipt,
                payment_capture: 1
            };

            const order = await this.razorpay.orders.create(options);
            return order;
        } catch (error) {
            console.error('Razorpay order creation error:', error);
            throw error;
        }
    }

    // Verify payment signature
    verifyPaymentSignature(orderId, paymentId, signature) {
        const generatedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(`${orderId}|${paymentId}`)
            .digest('hex');

        return generatedSignature === signature;
    }

    // Fetch payment details
    async getPaymentDetails(paymentId) {
        try {
            const payment = await this.razorpay.payments.fetch(paymentId);
            return payment;
        } catch (error) {
            console.error('Fetch payment error:', error);
            throw error;
        }
    }

    // Create refund
    async createRefund(paymentId, amount) {
        try {
            const refund = await this.razorpay.payments.refund(paymentId, {
                amount: amount * 100
            });
            return refund;
        } catch (error) {
            console.error('Refund creation error:', error);
            throw error;
        }
    }
}

module.exports = new PaymentService();
