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

    window.setTimeout(() => {
        splash.classList.add("hide");
        splash.setAttribute("aria-hidden", "true");
        window.setTimeout(removeSplash, 500);
    }, 2400);
})();
