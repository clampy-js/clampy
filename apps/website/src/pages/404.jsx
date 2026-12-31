import React from 'react'
import Layout from '../components/layout'

const NotFoundPage = () => (
  <Layout>
    <main className="not-found">
      <p className="section-note">404 / not found</p>
      <h1>That page<br />wandered off.</h1>
      <p>You just hit a route that doesn&#39;t exist... the sadness.</p>
      <a className="button button-dark" href="/">Return home <span>↗</span></a>
    </main>
  </Layout>
)

export default NotFoundPage
