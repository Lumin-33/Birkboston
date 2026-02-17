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

                <div className="relative overflow-hidden">
                    <div className="flex gap-6 animate-marquee-reverse hover:[animation-play-state:paused]">
                        {[...Array(2)].map((_, i) => (
                            <div key={i} className="flex gap-6 shrink-0">
                                <div className="brand-item flex-shrink-0 w-60 text-center">
                                    <img
                                        src="/lacoste.png"
                                        alt="Lacoste"
                                        className="w-full mx-auto object-contain"
                                    />
                                    <p className="mt-2 font-bold text-2xl">Lacoste</p>
                                </div>

                                <div className="brand-item flex-shrink-0 w-60 text-center">
                                    <img
                                        src="/hugo-boss.png"
                                        alt="Hugo Boss"
                                        className="w-full mx-auto object-contain"
                                    />
                                    <p className="mt-2 font-bold text-2xl">Hugo Boss</p>
                                </div>

                                <div className="brand-item flex-shrink-0 w-60 text-center">
                                    <img
                                        src="/ralph-lauren.png"
                                        alt="Ralph Lauren"
                                        className="w-full mx-auto object-contain"
                                    />
                                    <p className="mt-2 font-bold text-2xl">Ralph Lauren</p>
                                </div>

                                <div className="brand-item flex-shrink-0 w-60 text-center">
                                    <img
                                        src="/the-north-face.png"
                                        alt="The North Face"
                                        className="w-full mx-auto object-contain"
                                    />
                                    <p className="mt-2 font-bold text-2xl">The North Face</p>
                                </div>

                                <div className="brand-item flex-shrink-0 w-60 text-center">
                                    <img
                                        src="/newbalance.png"
                                        alt="New Balance"
                                        className="w-full mx-auto object-contain"
                                    />
                                    <p className="mt-2 font-bold text-2xl">New Balance</p>
                                </div>

                                <div className="brand-item flex-shrink-0 w-60 text-center">
                                    <img
                                        src="/adidas.png"
                                        alt="Adidas"
                                        className="w-full mx-auto object-contain"
                                    />
                                    <p className="mt-2 font-bold text-2xl">Adidas</p>
                                </div>
                                <div className="brand-item flex-shrink-0 w-60 text-center">
                                    <img
                                        src="/nike.png"
                                        alt="Nike"
                                        className="w-full mx-auto object-contain"
                                    />
                                    <p className="mt-2 font-bold text-2xl">Nike</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
