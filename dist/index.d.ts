export type StretchResult = {
    isStretched: boolean;
    difference: number;
    naturalAspectRatio: number;
    displayedAspectRatio: number;
    naturalWidth: number;
    naturalHeight: number;
    displayedWidth: number;
    displayedHeight: number;
    objectFit: string | null;
};
export type StretchOptions = {
    respectObjectFit?: boolean;
    assertNotStretched?: boolean;
};
declare global {
    namespace Cypress {
        interface Chainable {
            /**
             * Asserts the yielded element (must be exactly one <img>) is NOT stretched.
             * Threshold is fixed at 0.
             */
            checkImageNotStretched(options?: StretchOptions): Chainable<JQuery<HTMLImageElement>>;
        }
    }
}
export declare function registerImageStretchCommand(): void;
export {};
