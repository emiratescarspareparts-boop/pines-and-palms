import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Footer from '../../components/footer.js';
import RelatedPost from './relatedpost/page.js';
import carBlog from '../../public/lib/blog.json';

export const revalidate = 86400;
export const dynamic = 'force-static';
export const dynamicParams = false;


export default function Blog() {
  const blogPost = carBlog;

  return (
    <>
      <div className="container mx-auto w-full">
        <div className="w-full p-4">
          {/* Page-level H1 for SEO */}
          <header className="mb-6">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900">
              Emirates Car Blog &amp; Auto Guides
            </h1>
            <p className="text-gray-600 mt-2">
              Latest automotive news, car reviews, and spare parts buying guides in the UAE.
            </p>
          </header>

          <div className="flex gap-6 xs:grid xs:grid-cols-1 sm:grid sm:grid-cols-1 2xs:grid 2xs:grid-cols-1">
            {/* Primary Content Area */}
            <main className="w-3/4 xs:w-full sm:w-full 2xs:w-full">

              {/* STATIC BLOG CARD: /blog/how-to-buy-used-parts-in-uae */}
              <article className="py-3">
                <div className="border border-gray-200 p-3 rounded-sm hover:shadow-md transition-shadow">
                  <Link
                    href="/blog/how-to-buy-used-parts-in-uae"
                    className="block w-full bg-blue-200 rounded-xl overflow-hidden"
                  >
                    <Image
                      alt="How to buy used car parts in UAE guide"
                      src={`/img/blog/flooded-cars.png`} // Update with your actual image filename
                      width={940}
                      height={350}
                      className="w-full h-auto object-cover"
                    />
                  </Link>

                  <header className="pt-5">
                    <h2 className="text-4xl xs:text-lg sm:text-md md:text-lg font-bold font-sans text-blue-500 hover:underline">
                      <Link href="/blog/how-to-buy-used-parts-in-uae">
                        How to Buy Used Car Parts in the UAE: Complete Guide{' '}
                        <i className="fa fa-link" aria-hidden="true"></i>
                      </Link>
                    </h2>

                    <p className="text-sm text-gray-400 font-semibold uppercase pb-5 xs:pb-3 xs:text-xs mt-1">
                      <span>5 MIN READ</span> -{' '}
                      <time dateTime="2025-01-15">JANUARY 15, 2025</time>
                    </p>
                  </header>

                  <hr className="py-2" />

                  <footer className="flex items-center pb-5 xs:py-1">
                    <Image
                      alt="Emirates Car author avatar"
                      className="rounded-full"
                      src="/img/avatar.png"
                      width={50}
                      height={50}
                    />
                    <p className="text-base xs:text-md font-normal px-2">
                      <strong>Author:</strong>{' '}
                      <span rel="author">Emirates Car Team</span>
                    </p>
                  </footer>
                </div>
              </article>

              {/* DYNAMIC BLOG CARDS FROM JSON */}
              {blogPost.map((post) => (
                <article key={post.SLUG || post.TITLE} className="py-3">
                  <div className="border border-gray-200 p-3 rounded-sm hover:shadow-md transition-shadow">
                    <Link
                      href={`/blog/${post.SLUG}`}
                      className="block w-full bg-blue-200 rounded-xl overflow-hidden"
                    >
                      <Image
                        alt={post.ALT || post.TITLE}
                        src={`/img/blog/${post.IMG}`}
                        width={940}
                        height={350}
                        className="w-full h-auto object-cover"
                      />
                    </Link>

                    <header className="pt-5">
                      <h2 className="text-4xl xs:text-lg sm:text-md md:text-lg font-bold font-sans text-blue-500 hover:underline">
                        <Link href={`/blog/${post.SLUG}`}>
                          {post.TITLE}{' '}
                          <i className="fa fa-link" aria-hidden="true"></i>
                        </Link>
                      </h2>

                      <p className="text-sm text-gray-400 font-semibold uppercase pb-5 xs:pb-3 xs:text-xs mt-1">
                        <span>{post.TIME}</span> -{' '}
                        <time dateTime={post.DATE_PUBLISHED}>
                          {post.DATE_PUBLISHED}
                        </time>
                      </p>
                    </header>

                    <hr className="py-2" />

                    <footer className="flex items-center pb-5 xs:py-1">
                      <Image
                        alt={`${post.AUTHOR} avatar`}
                        className="rounded-full"
                        src="/img/avatar.png"
                        width={50}
                        height={50}
                      />
                      <p className="text-base xs:text-md font-normal px-2">
                        <strong>Author:</strong>{' '}
                        <span rel="author">{post.AUTHOR}</span>
                      </p>
                    </footer>
                  </div>
                </article>
              ))}

              {/* POPULAR POSTS SECTION */}
              <section aria-labelledby="popular-posts-heading" className="pt-5">
                <h2
                  id="popular-posts-heading"
                  className="text-4xl font-serif font-bold pb-2"
                >
                  Popular Posts
                </h2>

                <div className="grid grid-cols-2 gap-4 xs:grid-cols-1 2xs:grid-cols-1 py-5">
                  <article className="shadow-2xl rounded-sm overflow-hidden">
                    <div className="flex h-full">
                      <Link
                        href="/blog/ferrari-portofino-m"
                        className="w-1/2 bg-blue-300 flex items-center justify-center text-center"
                      >
                        <Image
                          alt="Ferrari Portofino M exterior"
                          src="/img/blog/popular_portofino.png"
                          width={250}
                          height={120}
                          className="object-cover"
                        />
                      </Link>
                      <div className="w-1/2 p-4 flex flex-col justify-between">
                        <h3 className="font-bold text-sm mb-1 text-gray-900">
                          <Link
                            href="/blog/ferrari-portofino-m"
                            className="hover:underline"
                          >
                            Ferrari Portofino M Review
                          </Link>
                        </h3>
                        <p className="text-xs font-mono text-gray-700">
                          The letter M stands for &quot;Modificato&quot; (meaning
                          modified version of Ferrari). It&apos;s a facelift of the
                          original Ferrari...
                        </p>
                      </div>
                    </div>
                  </article>

                  <article className="shadow-2xl rounded-sm overflow-hidden">
                    <div className="flex h-full">
                      <Link
                        href="/blog/ferrari-f8-spider-2022"
                        className="w-1/2 bg-purple-300 flex items-center justify-center text-center"
                      >
                        <Image
                          alt="Ferrari F8 Spider 2022"
                          src="/img/blog/popular_f8_spider.png"
                          width={250}
                          height={120}
                          className="object-cover"
                        />
                      </Link>
                      <div className="w-1/2 p-4 flex flex-col justify-between">
                        <h3 className="font-bold text-sm mb-1 text-gray-900">
                          <Link
                            href="/blog/ferrari-f8-spider-2022"
                            className="hover:underline"
                          >
                            Ferrari F8 Spider 2022 Specs &amp; Price
                          </Link>
                        </h3>
                        <p className="text-xs font-mono text-gray-700">
                          The price of F8 Spider 2022 is $350,000 USD. 3.9L
                          twin-turbo V8 engine. 710 HP and 568 LB-FT Torque. 0-60
                          MPH in 2.9 Seconds...
                        </p>
                      </div>
                    </div>
                  </article>
                </div>
              </section>
            </main>

            {/* Sidebar */}
            <aside
              aria-label="Related Posts"
              className="w-1/4 xs:w-full sm:w-full 2xs:w-full"
            >
              <RelatedPost />
            </aside>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}