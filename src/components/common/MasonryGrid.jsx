import React, { useState, useEffect } from 'react';

/**
 * MasonryGrid - A layout utility that uses Flexbox columns to create a fluid masonry flow.
 * Items naturally distribute across columns to ensure horizontal alignment of the top items,
 * while lower cards flow seamlessly upward with zero ghost white-space.
 */
const MasonryGrid = ({ children, className = '' }) => {
    const [cols, setCols] = useState(3);

    useEffect(() => {
        const updateCols = () => {
            if (window.innerWidth < 768) setCols(1);
            else if (window.innerWidth < 1024) setCols(2);
            else setCols(3);
        };
        updateCols();
        window.addEventListener('resize', updateCols);
        return () => window.removeEventListener('resize', updateCols);
    }, []);

    // Clean and flatten children, diving into fragments so multiple returned cards act as siblings
    const getChildren = (children) => {
        let result = [];
        React.Children.forEach(children, (child) => {
            if (React.isValidElement(child) && child.type === React.Fragment) {
                result.push(...getChildren(child.props.children));
            } else if (child !== null && child !== undefined) {
                result.push(child);
            }
        });
        return result;
    };

    const flatChildren = getChildren(children);
    const columns = Array.from({ length: cols }, () => []);
    
    // Distribute children round-robin left-to-right
    flatChildren.forEach((child, i) => {
        columns[i % cols].push(child);
    });

    return (
        <div className={`flex gap-4 items-start w-full min-w-0 ${className}`}>
            {columns.map((col, i) => (
                <div key={i} className="flex-1 min-w-0 flex flex-col gap-4">
                    {col}
                </div>
            ))}
        </div>
    );
};

export default MasonryGrid;
