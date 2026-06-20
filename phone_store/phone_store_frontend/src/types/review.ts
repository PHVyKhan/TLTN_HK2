export interface Review {
    id: number;
    userId: number;
    userName: string;
    rating: number;
    comment: string;
    createdAt: string;
    reply?: string;
    repliedBy?: string;
    repliedAt?: string;
    approved?: boolean;
    productId: number;
    productName?: string;
}

export interface ReviewSectionProps {
    productId: number;
}