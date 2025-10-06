import React, { useRef, useState, useEffect, useContext } from 'react'
import Logo from '../assets/LogoDark.png';
import { Link, useLocation, useNavigate } from 'react-router-dom'
import FinishRide from '../components/FinishRide'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import LiveTracking from '../components/LiveTracking'
import { SocketContext } from '../context/SocketContext'
import axios from 'axios'

const CaptainRiding = () => {
    const [ finishRidePanel, setFinishRidePanel ] = useState(false)
    const finishRidePanelRef = useRef(null)
    const location = useLocation()
    const rideData = location.state?.ride
    
    const [distanceToDestination, setDistanceToDestination] = useState('Calculating...')
    const [captainLocation, setCaptainLocation] = useState(null)
    const [isCalculating, setIsCalculating] = useState(true)
    const [liveTrackingDistance, setLiveTrackingDistance] = useState(null)

    // New state for ride completion
    const [rideCompleted, setRideCompleted] = useState(false)
    const [paymentInfo, setPaymentInfo] = useState(null)

    const { socket } = useContext(SocketContext)
    const navigate = useNavigate()

    const handleDistanceUpdate = (distanceData) => {
        console.log(' Received accurate distance update from LiveTracking:', distanceData);
        console.log(' Distance:', distanceData.distanceText);
        console.log(' Duration:', distanceData.durationText);
        setLiveTrackingDistance(distanceData);
        setIsCalculating(false);
    };

    // Initialize with fallback data while waiting for LiveTracking to provide accurate data
    useEffect(() => {
        console.log('CaptainRiding: useEffect triggered with rideData:', rideData);
        
        if (!rideData?.destination) {
            console.log('No ride data or destination found');
            setDistanceToDestination('No destination');
            setIsCalculating(false);
            return;
        }

        // Set initial state - LiveTracking will update with accurate data
        setDistanceToDestination('Loading route...');
        setIsCalculating(true);
        
        // Set a fallback timeout in case LiveTracking doesn't provide data
        const fallbackTimeout = setTimeout(() => {
            if (!liveTrackingDistance) {
                console.log('LiveTracking timeout, using fallback');
                if (rideData?.distance && rideData.distance > 0) {
                    const distanceKm = (rideData.distance / 1000).toFixed(1);
                    setDistanceToDestination(`${distanceKm} km (stored)`);
                } else {
                    setDistanceToDestination('Distance unavailable');
                }
                setIsCalculating(false);
            }
        }, 5000); // 5 second timeout
        
        return () => clearTimeout(fallbackTimeout);
    }, [rideData, liveTrackingDistance]);

    // Effect to handle when LiveTracking updates distance (for dynamic updates)
    useEffect(() => {
        if (liveTrackingDistance) {
            console.log('LiveTracking distance state updated:', liveTrackingDistance);
            setDistanceToDestination(liveTrackingDistance.distanceText + ' (route)');
            setIsCalculating(false);
        }
    }, [liveTrackingDistance]);

    // Socket listener for payment completion and ride ending
    useEffect(() => {
        const handlePaymentCompletedRideEnded = (data) => {
            console.log('Payment completed and ride ended automatically:', data);
            setRideCompleted(true);
            setPaymentInfo({
                method: data.paymentMethod,
                amount: data.amount,
                ride: data.ride
            });
            // Navigate back to captain home after a delay
            setTimeout(() => {
                navigate('/captain-home');
            }, 3000);
        };

        socket.on('payment-completed-ride-ended', handlePaymentCompletedRideEnded);

        return () => {
            socket.off('payment-completed-ride-ended', handlePaymentCompletedRideEnded);
        };
    }, [socket, navigate]);

    useEffect(() => {
        const handleNewRide = (data) => {
            console.log('New ride received:', data);
            setRide(data);
            setRidePopupPanel(true);
        };
        
        socket.on('new-ride', handleNewRide);
        
        return () => {
            socket.off('new-ride', handleNewRide);
        };
    }, []);
    useGSAP(function () {
        if (finishRidePanel) {
            gsap.to(finishRidePanelRef.current, {
                transform: 'translateY(0)'
            })
        } else {
            gsap.to(finishRidePanelRef.current, {
                transform: 'translateY(100%)'
            })
        }
    }, [ finishRidePanel ])


    return (
        <div className='h-screen flex flex-col'>
            {/* Header */}
            <div className='fixed top-0 left-0 right-0 z-20 bg-white shadow-sm border-b border-gray-200 p-6'>
                <div className='flex items-center justify-between max-w-screen-xl mx-auto'>
                    <img className='w-16' src={Logo} alt="AutoGo Logo" />
                    <Link to='/captain-home' className='h-10 w-10 bg-white flex items-center justify-center rounded-full shadow-md hover:shadow-lg transition-shadow'>
                        <i className="text-lg font-medium ri-logout-box-r-line text-gray-600"></i>
                    </Link>
                </div>
            </div>

            {/* Map Section - Takes full height minus header and bottom panel */}
            <div className='flex-1 pt-24 pb-32'> {/* 96px top padding for header, 128px bottom padding for panel */}
                <LiveTracking
                    pickup={rideData?.pickup}
                    destination={rideData?.destination}
                    onDistanceUpdate={handleDistanceUpdate}
                />
            </div>

            {/* Bottom Panel */}
            <div className='fixed bottom-0 left-0 right-0 z-20 bg-yellow-400 p-6 pt-10 shadow-lg border-t border-yellow-500'
                onClick={() => {
                    setFinishRidePanel(true)
                }}
            >
                <h5 className='p-1 text-center w-[90%] absolute top-0' onClick={() => {}}>
                    <i className="text-3xl text-gray-800 ri-arrow-up-wide-line"></i>
                </h5>
                <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                        <h4 className='text-xl font-semibold text-gray-800'>{distanceToDestination}</h4>
                        {isCalculating && (
                            <div className='w-4 h-4 border-2 border-gray-800 border-t-transparent rounded-full animate-spin' title='Calculating distance...'></div>
                        )}
                        {!isCalculating && distanceToDestination.includes('route') && (
                            <div className='w-2 h-2 bg-green-500 rounded-full animate-pulse' title='Live route data from maps'></div>
                        )}
                        {!isCalculating && distanceToDestination.includes('stored') && (
                            <div className='w-2 h-2 bg-blue-500 rounded-full' title='Stored trip distance'></div>
                        )}
                    </div>
                    <button className='bg-green-600 hover:bg-green-700 text-white font-semibold p-3 px-10 rounded-lg transition-colors shadow-md hover:shadow-lg'>
                        Complete Ride
                    </button>
                </div>
            </div>

            {/* Ride Completion Overlay */}
            {rideCompleted && (
                <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
                    <div className='bg-white rounded-2xl shadow-2xl w-full max-w-md mx-auto overflow-hidden'>
                        <div className='bg-green-600 text-white p-6'>
                            <div className='text-center'>
                                <div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
                                    <svg className='w-8 h-8 text-green-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 13l4 4L19 7' />
                                    </svg>
                                </div>
                                <h2 className='text-2xl font-bold mb-2'>Ride Completed!</h2>
                                <p className='text-green-100'>Payment received and ride ended automatically</p>
                            </div>
                        </div>
                        <div className='p-6'>
                            <div className='space-y-3'>
                                <div className='flex justify-between items-center p-3 bg-gray-50 rounded-lg'>
                                    <span className='font-medium'>Payment Method:</span>
                                    <span className='capitalize'>{paymentInfo?.method}</span>
                                </div>
                                <div className='flex justify-between items-center p-3 bg-gray-50 rounded-lg'>
                                    <span className='font-medium'>Amount Received:</span>
                                    <span className='text-green-600 font-bold'>₹{paymentInfo?.amount}</span>
                                </div>
                            </div>
                            <p className='text-center text-gray-600 mt-4 text-sm'>
                                Returning to dashboard in a few seconds...
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Finish Ride Panel */}
            <div ref={finishRidePanelRef} className='fixed w-full z-[500] bottom-0 translate-y-full bg-white px-3 py-10 pt-12 shadow-2xl'>
                <FinishRide
                    ride={rideData}
                    setFinishRidePanel={setFinishRidePanel}
                />
            </div>
        </div>
    )
}

export default CaptainRiding