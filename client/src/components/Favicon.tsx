import React from 'react';
import { Helmet } from 'react-helmet';

export default function Favicon() {
  return (
    <Helmet>
      <link rel="icon" href="/favicon.ico" sizes="any" />
      <link rel="icon" href="/icon.png" type="image/png" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      <link rel="manifest" href="/manifest.json" />
      <meta name="theme-color" content="#f2a900" />
    </Helmet>
  );
}