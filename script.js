$(document).ready(function () {
  var apiKey = window.MOVIE_API_KEY || '';
  var apiUrl = 'https://www.omdbapi.com/';
  var searchTitle = '';
  var movieType = 'movie';
  var currentPage = 1;
  var totalPages = 1;
  var activeMovieId = '';

  $('#search-form').on('submit', function (event) {
    event.preventDefault();

    searchTitle = $('#movie-query').val().trim();
    movieType = $('#movie-type').val();
    currentPage = 1;

    if (searchTitle !== '') {
      searchMovies();
    }
  });

  function searchMovies() {
    if (apiKey === '') {
      return;
    }

    $('#results-section').prop('hidden', false);
    $('#movies-grid').empty();
    $('#pagination').empty().prop('hidden', true);
    $('#details-section').prop('hidden', true);
    $('#result-count').text('');
    $('#status-message').removeClass('error success').text('Searching...');

    $.getJSON(apiUrl, {
      apikey: apiKey,
      s: searchTitle,
      type: movieType,
      page: currentPage
    }, function (data) {
      if (data.Response === 'True') {
        totalPages = Math.ceil(Number(data.totalResults) / 10);
        $('#result-count').text('Results found: ' + data.totalResults);
        $('#status-message').removeClass('error').addClass('success').text('Results for "' + searchTitle + '"');
        showMovies(data.Search);
        showPagination();
      } else {
        $('#result-count').text('');
        if (data.Error === 'Movie not found!') {
          $('#status-message').removeClass('success').addClass('error').text('Movie not found!');
        } else {
          $('#status-message').removeClass('success').addClass('error').text('API error: ' + data.Error);
        }
      }
    }).fail(function () {
      $('#status-message').removeClass('success').addClass('error').text('Request failed. Check your internet connection.');
    });
  }

  function showMovies(movies) {
    $('#movies-grid').empty();

    movies.forEach(function (movie) {
      var card = $('<article>').addClass('movie-card');
      var info = $('<div>').addClass('movie-info');
      var poster;

      if (movie.Poster && movie.Poster !== 'N/A') {
        poster = $('<img>').addClass('movie-poster').attr('src', movie.Poster).attr('alt', movie.Title);
      } else {
        poster = $('<div>').addClass('poster-fallback').text('No poster');
      }

      var type = $('<p>').addClass('movie-type').text(movie.Type);
      var title = $('<h3>').addClass('movie-title').text(movie.Title);
      var year = $('<p>').addClass('movie-year').text(movie.Year);
      var detailsButton = $('<button>')
        .addClass('details-button')
        .attr('type', 'button')
        .attr('data-id', movie.imdbID)
        .text('Details');

      info.append(type, title, year, detailsButton);
      card.append(poster, info);
      $('#movies-grid').append(card);
    });
  }

  function showPagination() {
    $('#pagination').empty();

    if (totalPages <= 1) {
      return;
    }

    var previousButton = $('<button>')
      .addClass('page-button')
      .attr('data-page', currentPage - 1)
      .text('Previous')
      .prop('disabled', currentPage === 1);

    var pageText = $('<span>').text('Page ' + currentPage + ' of ' + totalPages);

    var nextButton = $('<button>')
      .addClass('page-button')
      .attr('data-page', currentPage + 1)
      .text('Next')
      .prop('disabled', currentPage === totalPages);

    $('#pagination').append(previousButton, pageText, nextButton).prop('hidden', false);
  }

  $('#pagination').on('click', 'button', function () {
    currentPage = Number($(this).attr('data-page'));
    searchMovies();
  });

  $('#movies-grid').on('click', '.details-button', function () {
    var movieId = $(this).attr('data-id');
    loadDetails(movieId);
  });

  function loadDetails(movieId) {
    if (apiKey === '') {
      return;
    }

    if (activeMovieId === movieId) {
      $('#details-section').prop('hidden', true);
      activeMovieId = '';
      return;
    }

    activeMovieId = movieId;
    $('#details-section').prop('hidden', false);
    $('#details-content').text('Loading details...');

    $.getJSON(apiUrl, {
      apikey: apiKey,
      i: movieId,
      plot: 'full'
    }, function (movie) {
      if (movie.Response === 'True') {
        showDetails(movie);
      } else {
        $('#details-content').text('Could not load movie details.');
      }
    }).fail(function () {
      $('#details-content').text('An error occurred while loading details.');
    });
  }

  function showDetails(movie) {
    var poster;
    var info = $('<div>').addClass('details-main');
    var facts = $('<div>').addClass('detail-facts');
    var meta = movie.Year || '';

    if (movie.Rated && movie.Rated !== 'N/A') {
      meta += ' • ' + movie.Rated;
    }
    if (movie.Runtime && movie.Runtime !== 'N/A') {
      meta += ' • ' + movie.Runtime;
    }
    if (movie.Genre && movie.Genre !== 'N/A') {
      meta += ' • ' + movie.Genre;
    }

    if (movie.Poster && movie.Poster !== 'N/A') {
      poster = $('<img>').addClass('details-poster').attr('src', movie.Poster).attr('alt', movie.Title);
    } else {
      poster = $('<div>').addClass('poster-fallback').text('No poster');
    }

    var title = $('<h3>').addClass('details-title').text(movie.Title);
    var rating = movie.imdbRating !== 'N/A' ? 'IMDb rating: ' + movie.imdbRating + '/10' : 'IMDb rating unavailable';
    var plot = movie.Plot !== 'N/A' ? movie.Plot : 'Plot not available.';

    info.append(title);
    info.append($('<p>').addClass('rating').text(rating));
    info.append($('<p>').addClass('details-meta').text(meta));
    info.append($('<p>').addClass('plot-label').text('Plot'));
    info.append($('<p>').addClass('details-plot').text(plot));

    addFact(facts, 'Director', movie.Director);
    addFact(facts, 'Cast', movie.Actors);
    addFact(facts, 'Writer', movie.Writer);
    addFact(facts, 'Released', movie.Released);
    addFact(facts, 'Country', movie.Country);
    addFact(facts, 'Language', movie.Language);
    addFact(facts, 'Awards', movie.Awards);
    addFact(facts, 'IMDb votes', movie.imdbVotes);

    info.append(facts);

    var layout = $('<div>').addClass('details-layout');
    layout.append(poster, info);
    $('#details-content').empty().append(layout);
  }

  function addFact(container, label, value) {
    if (value && value !== 'N/A') {
      var fact = $('<div>').addClass('detail-fact');
      fact.append($('<span>').addClass('detail-fact-label').text(label));
      fact.append($('<span>').addClass('detail-fact-value').text(value));
      container.append(fact);
    }
  }

  $('#close-details').on('click', function () {
    $('#details-section').prop('hidden', true);
    activeMovieId = '';
  });
});