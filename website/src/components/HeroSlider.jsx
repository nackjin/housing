import React, { useState, useEffect } from 'react';

const HeroSlider = ({ images, interval = 5000 }) => {
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
        }, interval);

        return () => clearInterval(timer);
    }, [images.length, interval, currentIndex]);

    return (
        <>
            <div className="absolute inset-0 z-0">
                {images.map((image, index) => (
                    <div
                        key={index}
                        className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ease-in-out ${index === currentIndex ? 'opacity-100' : 'opacity-0'
                            }`}
                    >
                        <div
                            key={index === currentIndex ? `active-${currentIndex}` : `idle-${index}`}
                            className={`absolute inset-0 bg-cover bg-center ${index === currentIndex ? 'animate-kenburns' : ''}`}
                            style={{ backgroundImage: `url(${image})` }}
                        />
                    </div>
                ))}
                {/* Overlays for text legibility */}
                <div className="absolute inset-0 bg-gradient-to-r from-secondary/95 via-secondary/85 to-secondary/70 md:via-secondary/70 md:to-secondary/20" />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 via-transparent to-transparent" />
            </div>

            {/* Slide indicators */}
            <div className="absolute bottom-28 md:bottom-32 left-0 right-0 z-20">
                <div className="container mx-auto px-4 flex gap-2">
                    {images.map((_, index) => (
                        <button
                            key={index}
                            type="button"
                            aria-label={`${index + 1}번째 사진 보기`}
                            onClick={() => setCurrentIndex(index)}
                            className={`h-1.5 rounded-full transition-all duration-500 ${index === currentIndex ? 'w-10 bg-white' : 'w-4 bg-white/40 hover:bg-white/70'
                                }`}
                        />
                    ))}
                </div>
            </div>
        </>
    );
};

export default HeroSlider;
