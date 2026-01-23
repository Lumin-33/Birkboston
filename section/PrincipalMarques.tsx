import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function PrincipalMarques() {
    const sectionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const section = sectionRef.current;

        if (section) {
            const items = section.querySelectorAll(".brand-item");

            gsap.fromTo(
                items,
                { opacity: 0, y: 50 },
                {
                    opacity: 1,
                    y: 0,
                    stagger: 0.2,
                    scrollTrigger: {
                        trigger: section,
                        start: "top 80%",
                        end: "bottom 20%",
                        toggleActions: "play none none reverse",
                    },
                }
            );
        }
    }, []);

    return (
        <section ref={sectionRef} className="w-full py-10 bg-white">
            <div className="max-w-7xl mx-auto px-4">
                <h2 className="text-2xl md:text-4xl font-bold text-center mb-8">
                    Marques principales
                </h2>

                <div className="flex gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory scroll-smooth">
                    {/* Item */}
                    <div className="brand-item flex-shrink-0 w-60 snap-start text-center">
                        <img
                            src="//codeparisien.com/cdn/shop/collections/Frame_279.png?v=1751324993&width=300"
                            alt="Lacoste"
                            className="w-full mx-auto object-contain"
                        />
                        <p className="mt-2 font-bold text-2xl">Lacoste</p>
                    </div>

                    <div className="brand-item flex-shrink-0 w-60 snap-start text-center">
                        <img
                            src="//codeparisien.com/cdn/shop/collections/Frame_281.png?v=1751324987&width=300"
                            alt="Hugo Boss"
                            className="w-full mx-auto object-contain"
                        />
                        <p className="mt-2 font-bold text-2xl">Hugo Boss</p>
                    </div>

                    <div className="brand-item flex-shrink-0 w-60 snap-start text-center">
                        <img
                            src="//codeparisien.com/cdn/shop/collections/Frame_280.png?v=1751324969&width=300"
                            alt="Ralph Lauren"
                            className="w-full mx-auto object-contain"
                        />
                        <p className="mt-2 font-bold text-2xl">Ralph Lauren</p>
                    </div>

                    <div className="brand-item flex-shrink-0 w-60 snap-start text-center">
                        <img
                            src="//codeparisien.com/cdn/shop/collections/Frame_282.png?v=1751324982&width=300"
                            alt="The North Face"
                            className="w-full mx-auto object-contain"
                        />
                        <p className="mt-2 font-bold text-2xl">The North Face</p>
                    </div>
                </div>
            </div>
        </section>
    );
}
