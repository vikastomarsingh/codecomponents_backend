// --- (A) Server Setup ---
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const crypto = require('crypto');
const Razorpay = require('razorpay');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'csfbhhdsse454ebdgfds6b6er@ebbbtjj5b'; // Use a strong secret, maybe from env vars

// --- (B) Middleware ---
app.use(cors());
app.use(express.json());

// --- (C) Razorpay Setup ---
// IMPORTANT: Replace with your actual Razorpay keys (store in environment variables)
const RAZORPAY_KEY_ID = 'YOUR_RAZORPAY_KEY_ID';
const RAZORPAY_KEY_SECRET = 'YOUR_RAZORPAY_KEY_SECRET';

const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET,
});

// --- (D) MongoDB Connection & Models ---
mongoose.connect('mongodb://localhost:27017/componentLibraryDB')
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.error('MongoDB Connection Error:', err));

// User Model
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  mobile: { type: String, required: true },
  password: { type: String, required: true },
  purchasedComponents: [{ type: String }] // Array of component IDs
});
const User = mongoose.model('User', userSchema);

// Component Model
const componentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true }, // e.g., 'pretty-button'
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, default: 0 }, // 0 for free, > 0 for pro
  code: { type: String, required: true }
});
const Component = mongoose.model('Component', componentSchema);


// --- (E) Authentication Middleware ---
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1]; // Bearer <token>
  if (!token) {
    return res.status(401).json({ message: 'Access denied. Malformed token.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // Adds { userId: '...' } to the request object
    next();
  } catch (ex) {
    res.status(400).json({ message: 'Invalid token.' });
  }
};

// --- (F) Component Data (for Seeding) ---
// This is the "database" of all components.
const allComponents = [
  // --- EXISTING COMPONENTS ---
  {
    id: 'pretty-button',
    name: 'PrettyButton',
    description: 'A button that is prettier than a normal one.',
    price: 0,
    code: `
import React from 'react';

// A stylish, reusable button component
export const PrettyButton = ({ variant = 'primary', children, ...props }) => {
  const baseStyle = 'px-5 py-2 font-medium rounded-lg shadow-md transition-all duration-300';
  const variants = {
    primary: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600',
    secondary: 'bg-gray-200 text-gray-800 hover:bg-gray-300',
  };
  return <button className={\`\${baseStyle} \${variants[variant]}\`} {...props}>{children}</button>;
};
`
  },
  {
    id: 'info-card',
    name: 'InfoCard',
    description: 'A card to display simple information.',
    price: 0,
    code: `
import React from 'react';

export const InfoCard = ({ title, children }) => (
  <div className="max-w-xs bg-white rounded-lg shadow-lg p-6">
    <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
    <p className="text-gray-600">{children}</p>
  </div>
);
`
  },
  {
    id: 'pro-modal',
    name: 'Pro Modal',
    description: 'A modal component for pro users.',
    price: 100, // This is a paid component
    code: `
import React from 'react';

export const ProModal = ({ onClose }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div className="bg-white rounded-lg shadow-2xl p-8 max-w-sm w-full">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Pro Component</h3>
        <p className="text-gray-600 mb-6">This is a premium component. Thank you for purchasing!</p>
        <button 
          onClick={onClose}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium"
        >
          Got it
        </button>
      </div>
    </div>
  </div>
);
`
  },
  {
    id: 'spinner',
    name: 'Loading Spinner',
    description: 'A simple loading spinner.',
    price: 0,
    code: `
import React from 'react';

export const Spinner = () => (
  <div className="w-12 h-12 border-4 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
);
`
  },
  {
    id: 'pro-badge',
    name: 'Pro Badge',
    description: 'A badge to indicate Pro features.',
    price: 50,
    code: `
import React from 'react';

export const ProBadge = () => (
  <span className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
    PRO
  </span>
);
`
  },
  {
    id: 'animated-toggle',
    name: 'Animated Toggle',
    description: 'A beautiful and smooth animated toggle switch.',
    price: 0,
    code: `
import React, { useState } from 'react';

export const AnimatedToggle = () => {
  const [isOn, setIsOn] = useState(false);
  return (
    <label htmlFor="toggle" className="flex items-center cursor-pointer">
      <div className="relative">
        <input 
          id="toggle" 
          type="checkbox" 
          className="sr-only" 
          checked={isOn}
          onChange={() => setIsOn(!isOn)} 
        />
        <div className="block bg-gray-600 w-14 h-8 rounded-full transition-colors"></div>
        <div 
          className={\`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform duration-300 ease-in-out \${isOn ? 'translate-x-6' : ''}\`}
        ></div>
      </div>
      <div className="ml-3 text-gray-300 font-medium">
        {isOn ? 'Enabled' : 'Disabled'}
      </div>
    </label>
  );
};
`
  },
  {
    id: 'gradient-card',
    name: 'Gradient Border Card (Pro)',
    description: 'A pro card component with an animated gradient border.',
    price: 150,
    code: `
import React from 'react';

// Note: This component requires CSS keyframes for the animation.
// @keyframes gradient-pulse {
//   0% { background-position: 0% 50%; }
//   50% { background-position: 100% 50%; }
//   100% { background-position: 0% 50%; }
// }
// .animate-gradient-pulse {
//   background-size: 200% 200%;
//   animation: gradient-pulse 3s ease-in-out infinite;
// }

export const GradientCard = ({ children }) => {
  return (
    <div 
      className="relative p-1 max-w-sm w-full rounded-lg overflow-hidden
                 bg-gradient-to-r from-purple-400 via-pink-500 to-red-500
                 animate-gradient-pulse"
      style={{ backgroundSize: '200% 200%' }}
    >
      <div className="bg-gray-800 p-6 rounded-lg h-full">
        {children}
      </div>
    </div>
  );
};

// Example Usage:
// <GradientCard>
//   <h3 className="text-xl font-bold text-white">Pro Component</h3>
//   <p className="text-gray-400 mt-2">This card really stands out!</p>
// </GradientCard>
`
  },
  {
    id: 'avatar-group',
    name: 'Avatar Group',
    description: 'A component to display a stacked group of user avatars.',
    price: 0,
    code: `
import React from 'react';

export const AvatarGroup = () => (
  <div className="flex -space-x-4">
    <img className="w-12 h-12 rounded-full border-4 border-gray-800 object-cover" src="https://placehold.co/100x100/6366F1/FFFFFF?text=A" alt="User A" />
    <img className="w-12 h-12 rounded-full border-4 border-gray-800 object-cover" src="https://placehold.co/100x100/EC4899/FFFFFF?text=B" alt="User B" />
    <img className="w-12 h-12 rounded-full border-4 border-gray-800 object-cover" src="https://placehold.co/100x100/22D3EE/FFFFFF?text=C" alt="User C" />
    <div className="w-12 h-12 rounded-full border-4 border-gray-800 bg-gray-700 flex items-center justify-center text-sm font-medium text-gray-300">
      +5
    </div>
  </div>
);
`
  },
  {
    id: 'metric-card',
    name: 'Metric Card',
    description: 'A card for displaying dashboard-style stats with an icon.',
    price: 0,
    code: `
import React from 'react';

export const MetricCard = () => (
  <div className="bg-gray-800 p-6 rounded-lg shadow-lg max-w-xs w-full">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-gray-400">Total Revenue</p>
      <span className="text-green-400">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
      </span>
    </div>
    <p className="text-3xl font-bold text-white mt-2">$45,231.89</p>
    <p className="text-sm text-gray-400 mt-1">+20.1% from last month</p>
  </div>
);
`
  },
  {
    id: 'step-progress',
    name: 'Step Progress (Pro)',
    description: 'A multi-step progress bar, perfect for wizards and forms.',
    price: 200,
    code: `
import React, { useState } from 'react';

const steps = ['Details', 'Address', 'Payment', 'Confirm'];

export const StepProgress = () => {
  const [currentStep, setCurrentStep] = useState(2);
  
  return (
    <div className="w-full max-w-md">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const stepIndex = index + 1;
          const isActive = stepIndex <= currentStep;
          return (
            <React.Fragment key={step}>
              <div className="flex flex-col items-center">
                <div 
                  className={\`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300
                    \${isActive ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-400'}\`}
                >
                  {stepIndex}
                </div>
                <p className={\`mt-2 text-sm font-medium \${isActive ? 'text-white' : 'text-gray-500'}\`}>{step}</p>
              </div>
              {stepIndex < steps.length && (
                <div 
                  className={\`flex-1 h-1 mx-2 transition-all duration-300
                    \${isActive ? 'bg-blue-600' : 'bg-gray-700'}\`}
                ></div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
`
  },
  {
    id: 'animated-tabs',
    name: 'Animated Tabs (Pro)',
    description: 'A tab component with a sliding active indicator.',
    price: 200,
    code: `
import React, { useState } from 'react';

export const AnimatedTabs = () => {
  const [activeTab, setActiveTab] = useState('details');
  const tabs = [
    { id: 'details', label: 'Details' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'shipping', label: 'Shipping' },
  ];
  
  const activeIndex = tabs.findIndex(tab => tab.id === activeTab);
  
  return (
    <div className="w-full max-w-md bg-gray-800 p-2 rounded-lg">
      <div className="relative flex p-1 bg-gray-900 rounded-md">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={\`relative z-10 flex-1 py-2 text-center text-sm font-medium rounded-md transition-colors
              \${activeTab === tab.id ? 'text-white' : 'text-gray-400 hover:text-white'}\`}
          >
            {tab.label}
          </button>
        ))}
        <div 
          className="absolute top-1 left-1 bottom-1 w-1/3 bg-blue-600 rounded-md shadow-lg transition-transform duration-300 ease-in-out"
          style={{ transform: \`translateX(\${activeIndex * 100}%)\` }}
        ></div>
      </div>
      <div className="p-4 mt-2 min-h-[50px]">
        <p className="text-white">Content for <span className="font-medium capitalize">{activeTab}</span></p>
      </div>
    </div>
  );
};
`
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid (Pro)',
    description: 'A modern, minimal bento grid layout component.',
    price: 350,
    code: `
import React from 'react';

export const BentoGrid = () => (
  <div className="grid grid-cols-3 grid-rows-2 gap-4 w-full max-w-2xl h-72">
    <div className="col-span-2 row-span-1 bg-gray-800 rounded-lg p-4 flex flex-col justify-between">
      <h3 className="text-lg font-semibold text-white">Main Feature</h3>
      <p className="text-sm text-gray-400">This is the primary cell in the grid.</p>
    </div>
    <div className="col-span-1 row-span-2 bg-gray-800 rounded-lg p-4">
      <h3 className="text-lg font-semibold text-white">Sidebar</h3>
      <p className="text-sm text-gray-400 mt-2">A taller cell for vertical content.</p>
    </div>
    <div className="col-span-1 row-span-1 bg-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-white">Metric 1</h3>
    </div>
    <div className="col-span-1 row-span-1 bg-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-white">Metric 2</h3>
    </div>
  </div>
);
`
  },
  // --- NEW COMPONENTS START HERE ---
  {
    id: 'breadcrumbs',
    name: 'Breadcrumbs',
    description: 'A simple breadcrumb navigation component.',
    price: 0,
    code: `
import React from 'react';

const BreadcrumbItem = ({ href, children, isCurrent }) => (
  <li className="flex items-center">
    <a 
      href={href || '#'} 
      className={\`\${isCurrent ? 'text-gray-400' : 'text-blue-400 hover:text-blue-300'} transition-colors\`}
      aria-current={isCurrent ? 'page' : undefined}
    >
      {children}
    </a>
    {!isCurrent && (
      <svg className="w-5 h-5 text-gray-500 mx-1" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
      </svg>
    )}
  </li>
);

export const Breadcrumbs = () => {
  const items = [
    { label: 'Home', href: '#' },
    { label: 'Components', href: '#' },
    { label: 'Breadcrumbs', href: '#', isCurrent: true },
  ];

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center">
        {items.map((item, index) => (
          <BreadcrumbItem key={index} href={item.href} isCurrent={item.isCurrent}>
            {item.label}
          </BreadcrumbItem>
        ))}
      </ol>
    </nav>
  );
};
`
  },
  {
    id: 'tooltip',
    name: 'Tooltip',
    description: 'A simple tooltip that appears on hover.',
    price: 0,
    code: `
import React from 'react';

export const Tooltip = ({ children, text }) => (
  <div className="relative inline-flex group">
    {children}
    <div 
      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 
                 bg-gray-900 text-white text-sm rounded-md 
                 opacity-0 group-hover:opacity-100 transition-opacity duration-300 
                 pointer-events-none whitespace-nowrap z-10"
    >
      {text}
      <div 
        className="absolute left-1/2 -translate-x-1/2 top-full 
                   w-0 h-0 border-x-4 border-x-transparent 
                   border-t-4 border-t-gray-900"
      ></div>
    </div>
  </div>
);

// Example usage:
// <Tooltip text="This is a tooltip!">
//   <button className="bg-blue-500 text-white px-4 py-2 rounded">
//     Hover me
//   </button>
// </Tooltip>
`
  },
  {
    id: 'accordion',
    name: 'Accordion (Pro)',
    description: 'A collapsible accordion component to hide and show content.',
    price: 150,
    code: `
import React, { useState } from 'react';

const AccordionItem = ({ title, children, isOpen, onClick }) => {
  return (
    <div className="border-b border-gray-700 last:border-b-0">
      <h2>
        <button
          type="button"
          className="flex items-center justify-between w-full p-5 font-medium text-left text-gray-300 hover:bg-gray-800 transition-colors"
          onClick={onClick}
          aria-expanded={isOpen}
        >
          <span>{title}</span>
          <svg
            className={\`w-5 h-5 transition-transform duration-300 \${isOpen ? 'rotate-180' : ''}\`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </h2>
      <div
        className={\`overflow-hidden transition-all duration-300 ease-in-out \${isOpen ? 'max-h-96' : 'max-h-0'}\`}
      >
        <div className="p-5 border-t border-gray-700 bg-gray-850">
          <p className="text-gray-400">{children}</p>
        </div>
      </div>
    </div>
  );
};

export const Accordion = () => {
  const [openIndex, setOpenIndex] = useState(0); // 0 = first item open

  const items = [
    { title: "What is CodeComponents?", content: "CodeComponents is a library of copy-paste React components to help you build UIs faster." },
    { title: "How do I use a Pro component?", content: "Once purchased, you get access to the component's code, which you can copy and paste into your project." },
    { title: "Can I get a refund?", content: "We offer a 7-day money-back guarantee if you are not satisfied with the Pro components." },
  ];

  return (
    <div className="w-full max-w-md bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
      {items.map((item, index) => (
        <AccordionItem 
          key={index} 
          title={item.title} 
          isOpen={openIndex === index}
          onClick={() => setOpenIndex(openIndex === index ? -1 : index)} // -1 = all closed
        >
          {item.content}
        </AccordionItem>
      ))}
    </div>
  );
};
`
  },
  {
    id: 'data-table',
    name: 'Data Table (Pro)',
    description: 'A styled data table for displaying user data.',
    price: 250,
    code: `
import React from 'react';

const users = [
  { id: 1, name: 'Jane Cooper', title: 'Regional Paradigm Technician', role: 'Admin', email: 'jane.cooper@example.com' },
  { id: 2, name: 'Cody Fisher', title: 'Product Directives Officer', role: 'Owner', email: 'cody.fisher@example.com' },
  { id: 3, name: 'Esther Howard', title: 'Forward Response Developer', role: 'Member', email: 'esther.howard@example.com' },
  { id: 4, name: 'Jenny Wilson', title: 'Central Security Manager', role: 'Member', email: 'jenny.wilson@example.com' },
];

export const DataTable = () => (
  <div className="w-full max-w-4xl bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
    <table className="min-w-full divide-y divide-gray-700">
      <thead className="bg-gray-800">
        <tr>
          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Name</th>
          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Title</th>
          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Role</th>
          <th scope="col" className="relative px-6 py-3">
            <span className="sr-only">Edit</span>
          </th>
        </tr>
      </thead>
      <tbody className="bg-gray-900 divide-y divide-gray-700">
        {users.map((user) => (
          <tr key={user.id} className="hover:bg-gray-800 transition-colors">
            <td className="px-6 py-4 whitespace-nowrap">
              <div className="flex items-center">
                <div className="text-sm font-medium text-white">{user.name}</div>
              </div>
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <div className="text-sm text-gray-400">{user.title}</div>
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <span 
                className={\`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                  \${user.role === 'Admin' ? 'bg-red-900 text-red-300' : 
                    user.role === 'Owner' ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-300'}\`
                }
              >
                {user.role}
              </span>
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
              <a href="#" className="text-blue-400 hover:text-blue-300">Edit</a>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
`
  },
  {
    id: 'kanban-board',
    name: 'Kanban Board (Pro)',
    description: 'A static, styled layout for a Kanban board.',
    price: 300,
    code: `
import React from 'react';

const KanbanCard = ({ title, tags }) => (
  <div className="bg-gray-900 p-4 rounded-lg border border-gray-700 shadow-lg mb-4">
    <h4 className="font-medium text-white mb-2">{title}</h4>
    <div className="flex flex-wrap gap-2">
      {tags.map(tag => (
        <span 
          key={tag.name} 
          className={\`text-xs font-medium px-2 py-0.5 rounded-full \${tag.color}\`}
        >
          {tag.name}
        </span>
      ))}
    </div>
  </div>
);

const KanbanColumn = ({ title, children }) => (
  <div className="flex-1 bg-gray-800 rounded-lg p-4 min-w-[300px]">
    <h3 className="text-lg font-semibold text-white mb-4">{title}</h3>
    <div>
      {children}
    </div>
  </div>
);

export const KanbanBoard = () => (
  <div className="w-full max-w-6xl p-4 bg-gray-950 rounded-lg overflow-x-auto">
    <div className="flex space-x-4">
      <KanbanColumn title="Backlog">
        <KanbanCard title="Design new homepage" tags={[{name: 'UI/UX', color: 'bg-pink-800 text-pink-300'}]} />
        <KanbanCard title="Setup CI/CD pipeline" tags={[{name: 'DevOps', color: 'bg-gray-700 text-gray-300'}]} />
      </KanbanColumn>
      <KanbanColumn title="In Progress">
        <KanbanCard title="Develop auth API" tags={[{name: 'Backend', color: 'bg-blue-800 text-blue-300'}]} />
        <KanbanCard title="Create component library" tags={[{name: 'Frontend', color: 'bg-purple-800 text-purple-300'}]} />
      </KanbanColumn>
      <KanbanColumn title="Review">
        <KanbanCard title="Implement payment gateway" tags={[{name: 'Backend', color: 'bg-blue-800 text-blue-300'}, {name: 'High Priority', color: 'bg-red-800 text-red-300'}]} />
      </KanbanColumn>
      <KanbanColumn title="Done">
        <KanbanCard title="Initial project setup" tags={[{name: 'DevOps', color: 'bg-gray-700 text-gray-300'}]} />
      </KanbanColumn>
    </div>
  </div>
);
`
  },

  {
    id: "magic-line-navbar",
    name: "Magic Line Navbar (Free)",
    description: "A navbar with a 'magic line' that animates to follow the user's hover.",
    price: 0,
    code: `
import React, { useState } from 'react';

// Data for the links
const navLinks = [
  { id: 1, text: 'Home', href: '#' },
  { id: 2, text: 'Features', href: '#' },
  { id: 3, text: 'Pricing', href: '#' },
  { id: 4, text: 'About Us', href: '#' },
];

export const MagicLineNavbar = () => {
  // Stores the DOMRect of the hovered item
  const [hoveredRect, setHoveredRect] = useState(null);
  // Stores the DOMRect of the parent nav
  const [navRect, setNavRect] = useState(null);

  const handleMouseLeave = () => {
    setHoveredRect(null);
  };

  const handleMouseEnter = (e) => {
    // Get the bounding box of the hovered link
    setHoveredRect(e.currentTarget.getBoundingClientRect());
    // Get the bounding box of the parent nav
    if (!navRect) {
      setNavRect(e.currentTarget.parentElement.getBoundingClientRect());
    }
  };

  // Calculate position and width of the magic line
  const magicLineStyle = {
    width: hoveredRect ? \`\${hoveredRect.width}px\` : '0px',
    transform: hoveredRect && navRect 
      ? \`translateX(\${hoveredRect.left - navRect.left}px)\` 
      : 'translateX(0px)',
    opacity: hoveredRect ? 1 : 0,
    transition: 'transform 0.3s ease-in-out, width 0.3s ease-in-out, opacity 0.2s',
  };

  return (
    <div className="flex justify-center items-center p-4 bg-gray-950">
      <nav 
        className="relative flex items-center p-4 bg-gray-900 rounded-lg shadow-lg"
        onMouseLeave={handleMouseLeave}
        // We use onMouseEnter on the nav to get the navRect as soon as the mouse enters
        onMouseEnter={(e) => {
          if (!navRect) {
            setNavRect(e.currentTarget.getBoundingClientRect());
          }
        }}
      >
        {/* The Magic Line */}
        <span
          className="absolute bottom-2 left-0 h-1 bg-cyan-400 rounded-full"
          style={magicLineStyle}
        />

        {/* Nav Links */}
        {navLinks.map((link) => (
          <a
            key={link.id}
            href={link.href}
            className="relative px-5 py-2 text-gray-300 font-medium z-10 hover:text-white transition-colors"
            onMouseEnter={handleMouseEnter}
          >
            {link.text}
          </a>
        ))}
      </nav>
    </div>
  );
};
`
},
  // --- NEW COMPONENTS END HERE ---
];


// --- (G) API Routes ---

// 1. Auth: Signup
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, mobile, password } = req.body;

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create and save new user
    user = new User({
      name,
      email,
      mobile,
      password: hashedPassword,
      purchasedComponents: [] // Start with no components
    });
    await user.save();

    // Generate JWT
    const payload = { userId: user.id };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

    // Return token and user info (excluding password)
    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile, purchasedComponents: user.purchasedComponents }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during signup.' });
  }
});

// 2. Auth: Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // Generate JWT
    const payload = { userId: user.id };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

    // Return token and user info
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile, purchasedComponents: user.purchasedComponents }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during login.' });
  }
});

// 3. Auth: Get Logged-in User (for verifying token)
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    // req.user.userId is from authMiddleware
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// 4. Components: Get All
// This route returns all components, but the frontend will handle locking/unlocking
app.get('/api/components', authMiddleware, async (req, res) => {
  try {
    const components = await Component.find();
    res.json(components);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching components.' });
  }
});

// 5. Payment: Create Order
app.post('/api/payment/order', authMiddleware, async (req, res) => {
  try {
    const { amount, currency } = req.body;

    const options = {
      amount: amount, // amount in the smallest currency unit (paise)
      currency: currency,
      receipt: `receipt_${Date.now()}`
    };

    const order = await razorpay.orders.create(options);
    res.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      razorpayKey: RAZORPAY_KEY_ID // Send key to frontend
    });

  } catch (err) {
    console.error('Razorpay order creation error:', err);
    res.status(500).json({ message: 'Error creating payment order.' });
  }
});

// 6. Payment: Verify
app.post('/api/payment/verify', authMiddleware, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      componentId
    } = req.body;

    // Create expected signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    // Compare signatures
    if (expectedSignature === razorpay_signature) {
      // Payment is successful
      
      // Find user and add the component to their purchased list
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found.' });
      }

      if (!user.purchasedComponents.includes(componentId)) {
        user.purchasedComponents.push(componentId);
        await user.save();
      }

      // Return success and updated user info
      res.json({ 
        success: true,
        message: 'Payment verified successfully.',
        user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile, purchasedComponents: user.purchasedComponents }
      });

    } else {
      // Payment verification failed
      res.status(400).json({ success: false, message: 'Payment verification failed.' });
    }

  } catch (err) {
    console.error('Payment verification error:', err);
    res.status(500).json({ message: 'Server error during payment verification.' });
  }
});


// 7. Utility: Seed Database
// This is a helper route to quickly populate the DB.
app.post('/api/seed', authMiddleware, async (req, res) => {
  try {
    // Clear existing components
    await Component.deleteMany({});
    
    // Insert all components
    await Component.insertMany(allComponents);
    
    res.status(201).json({ message: `Database seeded with ${allComponents.length} components.` });
  } catch (err) {
    console.error('Seeding error:', err);
    res.status(500).json({ message: 'Error seeding database.' });
  }
});


// --- (H) Start Server ---
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

