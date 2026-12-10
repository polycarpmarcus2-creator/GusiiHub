(() => {
    const splash = document.getElementById("custom-splash");
    if (!splash) return;

    const removeSplash = () => {
        splash.remove();
        document.body.classList.remove("has-custom-splash");
        document.body.classList.add("splash-complete");
    };
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shownThisSession = false;
    try {
        shownThisSession = sessionStorage.getItem("gusiihubSplashShown") === "true";
        if (!shownThisSession) sessionStorage.setItem("gusiihubSplashShown", "true");
    } catch {
        // Storage can be unavailable in private browsing; still show the intro once for this page load.
    }

    if (shownThisSession || reduceMotion) {
        removeSplash();
        return;
    }

    let closed = false;
    const closeSplash = () => {
        if (closed) return;
        closed = true;
        splash.classList.add("hide");
        splash.setAttribute("aria-hidden", "true");
        window.setTimeout(removeSplash, 600);
    };

    const animations = typeof splash.getAnimations === "function"
        ? splash.getAnimations({ subtree: true })
        : [];
    if (animations.length) {
        Promise.allSettled(animations.map(animation => animation.finished))
            .then(() => window.setTimeout(closeSplash, 500));
    } else {
        window.setTimeout(closeSplash, 2800);
    }
    // If a browser cancels an animation or background work stalls, still dismiss the splash.
    window.setTimeout(closeSplash, 4500);
})();
