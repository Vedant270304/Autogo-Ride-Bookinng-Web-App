import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom' // Added useLocation
import { useEffect, useContext } from 'react'
import { SocketContext } from '../context/SocketContext'
import { useNavigate } from 'react-router-dom'
import LiveTracking from '../components/LiveTracking'
import axios from 'axios'

const Riding = () => {
    const location = useLocation()
    const { ride } = location.state || {} // Retrieve ride data
    const { socket } = useContext(SocketContext)
    const navigate = useNavigate()

    // Payment related state
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const [paymentMethod, setPaymentMethod] = useState('')
    const [paymentStatus, setPaymentStatus] = useState('') // 'processing', 'success', 'failed'
    const [isProcessing, setIsProcessing] = useState(false)

    socket.on("ride-ended", () => {
        navigate('/home')
    })

    // Payment processing functions
    const handlePayment = async (method) => {
        setPaymentMethod(method)
        setIsProcessing(true)
        setPaymentStatus('processing')

        try {
            // Simulate payment processing time
            await new Promise(resolve => setTimeout(resolve, 2000))

            // Process payment based on method
            let paymentResult = false

            switch (method) {
                case 'cash':
                    paymentResult = await processCashPayment()
                    break
                case 'upi':
                    paymentResult = await processUPIPayment()
                    break
                case 'card':
                    paymentResult = await processCardPayment()
                    break
                default:
                    paymentResult = false
            }

            if (paymentResult) {
                setPaymentStatus('success')
                // Mark payment as completed in backend
                await confirmPayment()
                // Auto-close modal after success
                setTimeout(() => {
                    setShowPaymentModal(false)
                    setPaymentStatus('')
                    setPaymentMethod('')
                    // Navigate back to home after successful payment
                    navigate('/home')
                }, 2000)
            } else {
                setPaymentStatus('failed')
            }
        } catch (error) {
            console.error('Payment error:', error)
            setPaymentStatus('failed')
        } finally {
            setIsProcessing(false)
        }
    }

    const processCashPayment = async () => {
        // Simulate cash payment processing
        console.log('Processing cash payment...')
        // In a real app, this might involve confirming with driver
        return true
    }

    const processUPIPayment = async () => {
        // Simulate UPI payment processing
        console.log('Processing UPI payment...')
        // Simulate UPI app opening and confirmation
        return Math.random() > 0.1 // 90% success rate for demo
    }

    const processCardPayment = async () => {
        // Simulate card payment processing
        console.log('Processing card payment...')
        // Simulate card processing with validation
        return Math.random() > 0.05 // 95% success rate for demo
    }

    const confirmPayment = async () => {
        try {
            await axios.post(`${import.meta.env.VITE_BASE_URL}/rides/payment`, {
                rideId: ride._id,
                paymentMethod: paymentMethod,
                amount: ride.fare
            }, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                }
            })
            console.log('Payment confirmed in backend')
        } catch (error) {
            console.error('Failed to confirm payment in backend:', error)
            // Don't fail the payment if backend confirmation fails
        }
    }

    const retryPayment = () => {
        setPaymentStatus('')
        setIsProcessing(false)
    }


    return (
        <div className='h-screen'>
            <Link to='/home' className='fixed right-2 top-2 h-10 w-10 bg-white flex items-center justify-center rounded-full'>
                <i className="text-lg font-medium ri-home-5-line"></i>
            </Link>
            <div className='h-1/2'>
                <LiveTracking 
                    pickup={ride?.pickup} 
                    destination={ride?.destination} 
                />
            </div>
            <div className='h-1/2 p-4'>
                <div className='flex items-center justify-between'>
                    <img className='h-12' src="https://swyft.pl/wp-content/uploads/2023/05/how-many-people-can-a-uberx-take.jpg" alt="" />
                    <div className='text-right'>
                        <h2 className='text-lg font-medium capitalize'>{ride?.captain?.fullname?.firstname || 'Captain'}</h2>
                        <h4 className='text-xl font-semibold -mt-1 -mb-1'>{ride?.captain?.vehicle?.plate || 'Vehicle Plate'}</h4>
                        <p className='text-sm text-gray-600'>
                            {ride?.captain?.vehicle?.vehicleType === 'car' ? 'Car' :
                             ride?.captain?.vehicle?.vehicleType === 'auto' ? 'Auto Rickshaw' :
                             ride?.captain?.vehicle?.vehicleType === 'moto' ? 'Motorcycle' : 'Vehicle'}
                        </p>
                    </div>
                </div>

                <div className='flex gap-2 justify-between flex-col items-center'>
                    <div className='w-full mt-5'>

                        <div className='flex items-center gap-5 p-3 border-b-2'>
                            <i className="text-lg ri-map-pin-2-fill"></i>
                            <div>
                                <h3 className='text-lg font-medium'>Destination</h3>
                                <p className='text-sm -mt-1 text-gray-600'>{ride?.destination}</p>
                            </div>
                        </div>
                        <div className='flex items-center gap-5 p-3'>
                            <i className="ri-currency-line"></i>
                            <div>
                                <h3 className='text-lg font-medium'>₹{ride?.fare} </h3>
                                <p className='text-sm -mt-1 text-gray-600'>Cash Cash</p>
                            </div>
                        </div>
                    </div>
                </div>
                <button
                    onClick={() => setShowPaymentModal(true)}
                    className='w-full mt-5 bg-green-600 hover:bg-green-700 text-white font-semibold p-3 rounded-lg transition-colors shadow-md hover:shadow-lg'
                >
                    Make a Payment
                </button>
            </div>

            {/* Payment Modal */}
            {showPaymentModal && (
                <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
                    <div className='bg-white rounded-2xl shadow-2xl w-full max-w-md mx-auto overflow-hidden'>
                        {/* Header */}
                        <div className='bg-green-600 text-white p-6'>
                            <div className='flex items-center justify-between'>
                                <h2 className='text-xl font-bold'>Complete Payment</h2>
                                <button
                                    onClick={() => {
                                        if (!isProcessing) {
                                            setShowPaymentModal(false)
                                            setPaymentStatus('')
                                            setPaymentMethod('')
                                        }
                                    }}
                                    className='text-white hover:text-gray-200 text-2xl'
                                    disabled={isProcessing}
                                >
                                    ×
                                </button>
                            </div>
                            <div className='mt-4 text-center'>
                                <div className='text-3xl font-bold'>₹{ride?.fare}</div>
                                <div className='text-green-100 text-sm'>Ride Fare</div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className='p-6'>
                            {paymentStatus === 'processing' && (
                                <div className='text-center py-8'>
                                    <div className='w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4'></div>
                                    <h3 className='text-lg font-semibold mb-2'>Processing Payment</h3>
                                    <p className='text-gray-600'>Please wait while we process your {paymentMethod.toUpperCase()} payment...</p>
                                </div>
                            )}

                            {paymentStatus === 'success' && (
                                <div className='text-center py-8'>
                                    <div className='w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
                                        <svg className='w-6 h-6 text-green-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 13l4 4L19 7' />
                                        </svg>
                                    </div>
                                    <h3 className='text-lg font-semibold text-green-600 mb-2'>Payment Successful!</h3>
                                    <p className='text-gray-600'>Your payment has been processed successfully.</p>
                                </div>
                            )}

                            {paymentStatus === 'failed' && (
                                <div className='text-center py-8'>
                                    <div className='w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4'>
                                        <svg className='w-6 h-6 text-red-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
                                        </svg>
                                    </div>
                                    <h3 className='text-lg font-semibold text-red-600 mb-2'>Payment Failed</h3>
                                    <p className='text-gray-600 mb-4'>Your payment could not be processed. Please try again.</p>
                                    <button
                                        onClick={retryPayment}
                                        className='bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-medium'
                                    >
                                        Try Again
                                    </button>
                                </div>
                            )}

                            {paymentStatus === '' && (
                                <>
                                    <h3 className='text-lg font-semibold mb-4'>Choose Payment Method</h3>

                                    {/* Payment Methods */}
                                    <div className='space-y-3'>
                                        {/* Cash Payment */}
                                        <button
                                            onClick={() => handlePayment('cash')}
                                            className='w-full p-4 border-2 border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all flex items-center gap-3'
                                            disabled={isProcessing}
                                        >
                                            <div className='w-10 h-10 bg-green-100 rounded-full flex items-center justify-center'>
                                                <svg className='w-5 h-5 text-green-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z' />
                                                </svg>
                                            </div>
                                            <div className='text-left'>
                                                <div className='font-semibold'>Cash Payment</div>
                                                <div className='text-sm text-gray-600'>Pay driver directly</div>
                                            </div>
                                        </button>

                                        {/* UPI Payment */}
                                        <button
                                            onClick={() => handlePayment('upi')}
                                            className='w-full p-4 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all flex items-center gap-3'
                                            disabled={isProcessing}
                                        >
                                            <div className='w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center'>
                                                <svg className='w-5 h-5 text-blue-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z' />
                                                </svg>
                                            </div>
                                            <div className='text-left'>
                                                <div className='font-semibold'>UPI Payment</div>
                                                <div className='text-sm text-gray-600'>Paytm, Google Pay, PhonePe</div>
                                            </div>
                                        </button>

                                        {/* Card Payment */}
                                        <button
                                            onClick={() => handlePayment('card')}
                                            className='w-full p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all flex items-center gap-3'
                                            disabled={isProcessing}
                                        >
                                            <div className='w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center'>
                                                <svg className='w-5 h-5 text-purple-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' />
                                                </svg>
                                            </div>
                                            <div className='text-left'>
                                                <div className='font-semibold'>Card Payment</div>
                                                <div className='text-sm text-gray-600'>Credit/Debit Card</div>
                                            </div>
                                        </button>
                                    </div>

                                    {/* Security Note */}
                                    <div className='mt-6 p-3 bg-gray-50 rounded-lg'>
                                        <div className='flex items-center gap-2 text-sm text-gray-600'>
                                            <svg className='w-4 h-4 text-green-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' />
                                            </svg>
                                            <span>Your payment information is secure</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Riding